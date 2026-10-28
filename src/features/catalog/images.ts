// Upload limits of POST /products/{id}/images/upload (ProductImageService in the backend). The
// backend re-encodes every image to WebP, so shrinking it here first loses nothing.
export const MAX_IMAGE_BYTES = 1024 * 1024
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const IMAGE_ACCEPT = ACCEPTED_TYPES.join(',')

// Largest side and quality, tried in order until the image fits under the limit
const SHRINK_STEPS: [number, number][] = [
  [2000, 0.85],
  [1600, 0.8],
  [1200, 0.75],
  [1000, 0.7],
]

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
}

// Checks the type and shrinks photos over 1 MB (phone photos usually are) instead of rejecting them
export async function prepareImage(file: File): Promise<File> {
  if (!ACCEPTED_TYPES.includes(file.type)) throw new Error(`${file.name}: use a JPEG, PNG or WebP image.`)
  if (file.size <= MAX_IMAGE_BYTES) return file

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error(`${file.name} couldn't be read as an image.`)
  }
  try {
    const canvas = document.createElement('canvas')
    // Safari can't encode WebP and falls back to PNG, which rarely gets smaller
    const type = canvas.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg'
    for (const [maxSide, quality] of SHRINK_STEPS) {
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const blob = await encode(canvas, type, quality)
      if (blob && blob.size <= MAX_IMAGE_BYTES) {
        const name = `${file.name.replace(/\.[^.]+$/, '')}.${type === 'image/webp' ? 'webp' : 'jpg'}`
        return new File([blob], name, { type })
      }
    }
  } finally {
    bitmap.close()
  }
  throw new Error(`${file.name} is still over 1 MB after shrinking it. Use a smaller image.`)
}
