import { useEffect, useId, useState, type ChangeEvent, type ReactNode } from 'react'
import { ImagePlusIcon, LoaderCircleIcon, StarIcon, Trash2Icon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { IMAGE_ACCEPT, prepareImage } from '@/features/catalog/images'
import { catalogService } from '@/features/catalog/service'
import type { ProductImage } from '@/features/catalog/types'
import { errorMessage } from '@/lib/errorMessage'
import { cn } from 'cn'

// Prepares every picked file; the ones that can't be used are reported, the rest still go through
async function prepareAll(files: File[]) {
  const ready: File[] = []
  const problems: string[] = []
  for (const file of files) {
    try {
      ready.push(await prepareImage(file))
    } catch (err) {
      problems.push(errorMessage(err))
    }
  }
  return { ready, problems }
}

function Tile({ children, className }: { children: ReactNode; className?: string }) {
  return <li className={cn('group relative aspect-square overflow-hidden rounded-lg bg-muted ring-1 ring-border', className)}>{children}</li>
}

function PrimaryBadge() {
  return (
    <span className="absolute top-1.5 left-1.5 rounded-md bg-background/90 px-1.5 py-0.5 text-xs font-medium shadow-xs">Main</span>
  )
}

function AddTile({ busy, label, onFiles }: { busy: boolean; label: string; onFiles: (files: File[]) => void }) {
  const id = useId()
  function pick(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    // Cleared so picking the same file again still fires a change
    event.target.value = ''
    if (files.length) onFiles(files)
  }
  return (
    <Tile className="bg-transparent ring-0">
      <label
        htmlFor={id}
        className={cn(
          'grid size-full cursor-pointer place-content-center justify-items-center gap-1 rounded-lg border border-dashed border-input p-2 text-center text-xs text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
          busy && 'pointer-events-none opacity-60',
        )}
      >
        {busy ? <LoaderCircleIcon className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : <ImagePlusIcon className="size-5" aria-hidden />}
        {label}
        <input id={id} type="file" accept={IMAGE_ACCEPT} multiple disabled={busy} className="sr-only" onChange={pick} />
      </label>
    </Tile>
  )
}

const hint = 'JPEG, PNG or WebP. Larger photos are shrunk to fit the 1 MB limit.'

// ---- New product: files wait here and are uploaded once the product exists ----

function FilePreview({ file, alt }: { file: File; alt: string }) {
  const [src, setSrc] = useState<string | null>(null)
  // A data URL needs no cleanup, unlike an object URL revoked by StrictMode's double effects
  useEffect(() => {
    const reader = new FileReader()
    reader.onload = () => setSrc(typeof reader.result === 'string' ? reader.result : null)
    reader.readAsDataURL(file)
    return () => reader.abort()
  }, [file])
  return src ? <img src={src} alt={alt} className="size-full object-cover" /> : null
}

export function ImageQueue({ files, onChange }: { files: File[]; onChange: (files: File[]) => void }) {
  const [preparing, setPreparing] = useState(false)
  const [problems, setProblems] = useState<string[]>([])

  async function add(picked: File[]) {
    setPreparing(true)
    const { ready, problems: next } = await prepareAll(picked)
    setProblems(next)
    onChange([...files, ...ready])
    setPreparing(false)
  }

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm leading-none font-medium">Images</legend>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {files.map((file, index) => (
          <Tile key={`${file.name}-${file.size}-${file.lastModified}-${index}`}>
            <FilePreview file={file} alt={`New image ${index + 1}`} />
            {index === 0 && <PrimaryBadge />}
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              className="absolute top-1.5 right-1.5"
              aria-label={`Remove ${file.name}`}
              onClick={() => onChange(files.filter((_, i) => i !== index))}
            >
              <XIcon />
            </Button>
          </Tile>
        ))}
        <AddTile busy={preparing} label={preparing ? 'Preparing…' : 'Add images'} onFiles={(picked) => void add(picked)} />
      </ul>
      <p className="text-xs text-muted-foreground">{hint} The first image is the main one; they upload when you add the product.</p>
      {problems.map((problem) => <p key={problem} role="alert" className="text-sm text-destructive">{problem}</p>)}
    </fieldset>
  )
}

// ---- Existing product: every change is saved right away ----

interface ManagerProps {
  productId: string
  initialImages: ProductImage[]
  // Lets the page refresh its list (thumbnails) behind the dialog
  onChange: () => void
}

export function ProductImageManager({ productId, initialImages, onChange }: ManagerProps) {
  const [images, setImages] = useState(initialImages)
  const [uploading, setUploading] = useState<string | null>(null)
  // The image an action is running for, so only its buttons are disabled
  const [workingId, setWorkingId] = useState<string | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | null>(null)
  const [problems, setProblems] = useState<string[]>([])

  // Re-read after each change: the backend moves the main image around on its own
  async function refresh() {
    setImages(await catalogService.getImages(productId))
    onChange()
  }

  // One at a time, so a batch doesn't trip the rate limiter
  async function upload(picked: File[]) {
    setUploading('Preparing…')
    const { ready, problems: next } = await prepareAll(picked)
    for (const [index, file] of ready.entries()) {
      setUploading(ready.length > 1 ? `Uploading ${index + 1} of ${ready.length}…` : 'Uploading…')
      try {
        const created = await catalogService.uploadImage(productId, file)
        setImages((current) => [...current, created])
      } catch (err) {
        next.push(`${file.name}: ${errorMessage(err)}`)
      }
    }
    setProblems(next)
    setUploading(null)
    if (ready.length) await refresh().catch(() => onChange())
  }

  async function run(imageId: string, action: () => Promise<void>) {
    setWorkingId(imageId)
    setProblems([])
    try {
      await action()
      await refresh()
    } catch (err) {
      setProblems([errorMessage(err)])
    } finally {
      setWorkingId(null)
      setConfirmingId(null)
    }
  }

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm leading-none font-medium">Images</legend>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {images.map((image, index) => (
          <Tile key={image.id}>
            <img src={image.url} alt={`Image ${index + 1}`} loading="lazy" className="size-full object-cover" />
            {image.isPrimary && <PrimaryBadge />}
            {confirmingId === image.id ? (
              <div className="absolute inset-0 grid place-content-center gap-1.5 bg-background/90 p-2 text-center text-xs">
                <p className="font-medium">Delete this image?</p>
                <div className="flex justify-center gap-1">
                  <Button type="button" size="xs" variant="destructive" disabled={workingId === image.id} onClick={() => void run(image.id, () => catalogService.deleteImage(productId, image.id))}>
                    {workingId === image.id ? 'Deleting…' : 'Delete'}
                  </Button>
                  <Button type="button" size="xs" variant="outline" disabled={workingId === image.id} onClick={() => setConfirmingId(null)}>
                    Keep
                  </Button>
                </div>
              </div>
            ) : (
              <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                {!image.isPrimary && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon-xs"
                    aria-label={`Make image ${index + 1} the main image`}
                    title="Make main image"
                    disabled={workingId !== null}
                    onClick={() => void run(image.id, () => catalogService.setPrimaryImage(productId, image.id))}
                  >
                    <StarIcon />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-xs"
                  aria-label={`Delete image ${index + 1}`}
                  title="Delete image"
                  disabled={workingId !== null}
                  onClick={() => setConfirmingId(image.id)}
                >
                  <Trash2Icon />
                </Button>
              </div>
            )}
            {workingId === image.id && confirmingId !== image.id && (
              <div className="absolute inset-0 grid place-content-center bg-background/60">
                <LoaderCircleIcon className="size-5 animate-spin motion-reduce:animate-none" aria-label="Saving" />
              </div>
            )}
          </Tile>
        ))}
        <AddTile busy={uploading !== null} label={uploading ?? 'Add images'} onFiles={(picked) => void upload(picked)} />
      </ul>
      <p className="text-xs text-muted-foreground">{hint} Changes to images are saved right away.</p>
      {problems.map((problem) => <p key={problem} role="alert" className="text-sm text-destructive">{problem}</p>)}
    </fieldset>
  )
}
