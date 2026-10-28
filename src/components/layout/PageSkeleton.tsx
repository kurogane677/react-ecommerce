import { Skeleton } from '@/components/ui/skeleton'

// Shown by the layouts while a lazy-loaded page's chunk downloads
export function PageSkeleton({ className }: { className?: string }) {
  return (
    <div className={className ?? 'space-y-4 p-6'} aria-busy="true">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
