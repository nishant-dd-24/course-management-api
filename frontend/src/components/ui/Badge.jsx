import { cn } from "../../lib/cn";

const variants = {
    neutral: "border-line-strong text-ink-muted",
    warning: "border-warning bg-warning-soft text-warning",
};

export default function Badge({ variant = "neutral", className, children }) {
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-control border px-1.5 text-xs font-semibold",
                variants[variant] ?? variants.neutral,
                className
            )}
        >
            {children}
        </span>
    );
}
