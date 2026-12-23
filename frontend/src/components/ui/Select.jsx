import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/cn";

/** Native select with its own arrow, because the browser's arrow touches a custom border. */
export default function Select({ className, wrapperClassName, children, ...props }) {
    return (
        <div className={cn("relative", wrapperClassName)}>
            <select
                className={cn(
                    "w-full appearance-none truncate rounded-control border border-line-strong bg-surface pr-9 pl-3 text-ink transition-colors duration-150 ease-out",
                    "hover:border-ink aria-invalid:border-danger",
                    "disabled:cursor-not-allowed disabled:border-line disabled:bg-raised disabled:text-ink-muted",
                    className
                )}
                {...props}
            >
                {children}
            </select>
            <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
        </div>
    );
}
