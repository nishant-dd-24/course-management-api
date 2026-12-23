import Button from "./Button";

export default function EmptyState({ title, description, actionLabel, onAction, actionVariant = "primary" }) {
    return (
        <div className="border-y border-line py-10">
            <h2 className="text-xl">{title}</h2>
            <p className="mt-2 max-w-prose text-ink-muted">{description}</p>
            {actionLabel && onAction ? (
                <Button variant={actionVariant} onClick={onAction} className="mt-5">
                    {actionLabel}
                </Button>
            ) : null}
        </div>
    );
}
