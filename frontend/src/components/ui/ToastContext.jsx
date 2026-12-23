import { createContext, useContext, useState, useCallback, useMemo } from "react";
import { CheckCircle2, XCircle, X } from "lucide-react";
import { cn } from "../../lib/cn";
import Button from "./Button";

const ToastContext = createContext(null);

const SUCCESS_DURATION_MS = 6000;
const ACTION_DURATION_MS = 12000;

let toastCount = 0;

/**
 * Toasts report the outcome of an action. Success toasts leave after a few seconds; errors stay until
 * dismissed. `action` is { label, onAction }, for example an undo.
 */
export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const addToast = useCallback((toast) => {
        const id = ++toastCount;
        setToasts((prev) => [...prev, { ...toast, id }]);

        if (toast.variant === "success") {
            setTimeout(() => removeToast(id), toast.action ? ACTION_DURATION_MS : SUCCESS_DURATION_MS);
        }
    }, [removeToast]);

    const contextValue = useMemo(() => ({
        success: (title, description, action) => addToast({ title, description, action, variant: "success" }),
        error: (title, description) => addToast({ title, description, variant: "error" }),
    }), [addToast]);

    return (
        <ToastContext.Provider value={contextValue}>
            {children}
            {/* On the left, because row actions, pagination and dialogs' buttons sit on the right. */}
            <div
                role="region"
                aria-label="Notifications"
                aria-live="polite"
                className="pointer-events-none fixed bottom-0 left-0 z-50 flex max-h-dvh w-full flex-col gap-3 p-4 sm:w-96"
            >
                {toasts.map((t) => (
                    <Toast key={t.id} toast={t} onRemove={removeToast} />
                ))}
            </div>
        </ToastContext.Provider>
    );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error("useToast must be used within a ToastProvider");
    }
    return context;
}

const variants = {
    success: { icon: CheckCircle2, className: "text-success" },
    error: { icon: XCircle, className: "text-danger" },
};

function Toast({ toast, onRemove }) {
    const { icon: Icon, className } = variants[toast.variant];

    return (
        <div className="pointer-events-auto flex w-full items-start gap-3 rounded-overlay border border-line-strong bg-surface p-4 shadow-overlay motion-safe:animate-enter">
            <Icon className={cn("mt-0.5 size-5 shrink-0", className)} aria-hidden="true" />
            <div className="min-w-0 flex-1 text-sm wrap-anywhere">
                <p className="font-semibold">{toast.title}</p>
                {toast.description ? <p className="mt-0.5 text-ink-muted">{toast.description}</p> : null}
                {toast.action ? (
                    <Button
                        size="sm"
                        className="mt-3"
                        onClick={() => {
                            onRemove(toast.id);
                            toast.action.onAction();
                        }}
                    >
                        {toast.action.label}
                    </Button>
                ) : null}
            </div>
            <button
                type="button"
                onClick={() => onRemove(toast.id)}
                aria-label={`Dismiss notification: ${toast.title}`}
                className="-mt-1.5 -mr-1.5 flex size-8 shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors duration-150 ease-out hover:bg-raised hover:text-ink active:bg-line pointer-coarse:size-11"
            >
                <X className="size-4" aria-hidden="true" />
            </button>
        </div>
    );
}
