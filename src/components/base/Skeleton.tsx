interface SkeletonProps {
  className?: string;
}

/** Single skeleton block. Compose several to approximate the final layout. */
export function Skeleton({ className = "" }: SkeletonProps) {
  return <div className={`animate-pulse rounded bg-background-100 ${className}`} aria-hidden="true" />;
}

/** Table-shaped skeleton used by list/grid screens. */
export function TableSkeleton({ rows = 6, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="space-y-3 p-5" role="status" aria-busy="true">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-3">
          <Skeleton className="h-9 w-9 rounded-full" />
          {Array.from({ length: columns - 1 }).map((__, c) => (
            <Skeleton key={c} className={`h-4 ${c === 0 ? "flex-1" : "w-24"}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Card grid skeleton used by dashboards. */
export function CardGridSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" role="status" aria-busy="true">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="rounded-lg border border-background-200 bg-background-50 p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="mt-3 h-7 w-16" />
          <Skeleton className="mt-2 h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

export default Skeleton;