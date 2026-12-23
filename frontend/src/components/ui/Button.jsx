import { cn } from "../../lib/cn";
import { Loader2 } from "lucide-react";
import AppLink from "./AppLink";

const variants = {
    primary: "border-transparent bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-active",
    secondary: "border-line-strong bg-surface text-ink hover:border-ink hover:bg-raised active:bg-line",
    quiet: "border-transparent bg-transparent text-accent hover:bg-raised hover:text-accent-hover active:bg-line",
    danger: "border-transparent bg-danger text-on-danger hover:bg-danger-hover active:bg-danger-active",
};

const sizes = {
    sm: "min-h-9 px-3 text-sm pointer-coarse:min-h-11",
    md: "min-h-11 px-4 text-base",
};

function buttonClass({ variant, size, className }) {
    return cn(
        "inline-flex items-center justify-center gap-2 rounded-control border font-semibold whitespace-nowrap transition-colors duration-150 ease-out",
        "disabled:cursor-not-allowed disabled:border-line disabled:bg-raised disabled:text-ink-muted",
        "aria-busy:cursor-progress",
        variants[variant] ?? variants.secondary,
        sizes[size] ?? sizes.md,
        className
    );
}

/** While loading, the button stays focusable but ignores clicks, so keyboard focus is not lost. */
export default function Button({
    variant = "secondary",
    size = "md",
    className,
    type = "button",
    isLoading = false,
    onClick,
    children,
    ...props
}) {
    function handleClick(event) {
        if (isLoading) {
            event.preventDefault();
            return;
        }

        onClick?.(event);
    }

    return (
        <button
            type={type}
            onClick={handleClick}
            aria-disabled={isLoading || undefined}
            aria-busy={isLoading || undefined}
            className={buttonClass({ variant, size, className })}
            {...props}
        >
            {isLoading ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : null}
            {children}
        </button>
    );
}

/** A real link that looks like a button, for actions that open another page. */
export function ButtonLink({ variant = "secondary", size = "md", className, to, onNavigate, children, ...props }) {
    return (
        <AppLink to={to} onNavigate={onNavigate} className={buttonClass({ variant, size, className })} {...props}>
            {children}
        </AppLink>
    );
}
