import { Skeleton } from "@/components/ui/skeleton"

interface SettingsPageSkeletonProps {
  badgeWidth?: string
  headingWidth?: string
}

/** Shared loading placeholder for shop and platform settings. */
export function SettingsPageSkeleton({
  badgeWidth = "w-24",
  headingWidth = "w-40",
}: SettingsPageSkeletonProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-6 w-52" />
          <Skeleton className="mt-2 h-4 w-80" />
        </div>
        <Skeleton className={`h-6 rounded-full ${badgeWidth}`} />
      </div>
      <div className="surface-card p-6">
        <Skeleton className={`h-6 ${headingWidth}`} />
        <Skeleton className="mt-2 h-4 w-full max-w-xl" />
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
        <Skeleton className="mt-5 h-24 w-full" />
        <Skeleton className="mt-5 h-16 w-56" />
      </div>
    </div>
  )
}
