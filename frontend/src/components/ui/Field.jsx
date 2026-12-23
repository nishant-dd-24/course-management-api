import { useId } from "react";
import { cn } from "../../lib/cn";
import Select from "./Select";

const controlClass = cn(
    "w-full min-h-11 rounded-control border border-line-strong bg-surface px-3 py-2 text-base text-ink transition-colors duration-150 ease-out",
    "hover:border-ink aria-invalid:border-danger",
    "disabled:cursor-not-allowed disabled:border-line disabled:bg-raised disabled:text-ink-muted"
);

function FieldFrame({ label, hint, error, optional, className, children }) {
    const id = useId();
    const hintId = `${id}-hint`;
    const errorId = `${id}-error`;
    const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

    return (
        <div className={className}>
            <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
                {label}
                {optional ? <span className="font-normal text-ink-muted"> (optional)</span> : null}
            </label>
            {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
            {hint ? <p id={hintId} className="mt-1.5 text-sm text-ink-muted tabular-nums">{hint}</p> : null}
            {error ? <p id={errorId} className="mt-1.5 text-sm font-semibold text-danger">{error}</p> : null}
        </div>
    );
}

export function TextField({ label, hint, error, optional, className, trailing, ...props }) {
    return (
        <FieldFrame label={label} hint={hint} error={error} optional={optional} className={className}>
            {(ids) => (
                <div className="flex gap-2">
                    <input className={controlClass} {...ids} {...props} />
                    {trailing}
                </div>
            )}
        </FieldFrame>
    );
}

export function TextAreaField({ label, hint, error, optional, className, ...props }) {
    return (
        <FieldFrame label={label} hint={hint} error={error} optional={optional} className={className}>
            {(ids) => <textarea className={cn(controlClass, "resize-y")} {...ids} {...props} />}
        </FieldFrame>
    );
}

export function SelectField({ label, hint, error, className, children, ...props }) {
    return (
        <FieldFrame label={label} hint={hint} error={error} className={className}>
            {(ids) => (
                <Select className="min-h-11 text-base" {...ids} {...props}>
                    {children}
                </Select>
            )}
        </FieldFrame>
    );
}
