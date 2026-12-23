import { cn } from "../../lib/cn";

export default function Skeleton({ className }) {
    return <div className={cn("rounded-control bg-raised motion-safe:animate-pulse", className)} />;
}

/** Placeholder rows with the same rhythm as the ruled lists they stand in for. */
export function SkeletonRows({ rows, label, hasText = true }) {
    return (
        <div role="status">
            <span className="sr-only">{label}</span>
            <div aria-hidden="true" className="border-t border-line">
                {Array.from({ length: rows }, (_, index) => (
                    <div key={index} className="flex items-start justify-between gap-8 border-b border-line py-5">
                        <div className="flex-1">
                            <Skeleton className="h-6 w-3/5 max-w-sm" />
                            {hasText ? <Skeleton className="mt-3 h-4 w-full max-w-prose" /> : null}
                            {hasText ? <Skeleton className="mt-2 h-4 w-4/5 max-w-md" /> : null}
                        </div>
                        <Skeleton className="h-9 w-24 max-sm:hidden" />
                    </div>
                ))}
            </div>
        </div>
    );
}
