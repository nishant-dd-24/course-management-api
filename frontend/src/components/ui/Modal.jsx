import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { PAGE_TITLE_ID } from "./PageHeader";

/**
 * Native modal dialog: the browser traps focus, makes the page behind inert and returns focus on close.
 * `onClose` is a request; the dialog stays open until the parent sets `isOpen` to false.
 * An element with `data-autofocus` receives focus on open.
 */
export default function Modal({ isOpen, onClose, title, description, children }) {
    const dialogRef = useRef(null);
    const id = useId();

    useEffect(() => {
        const dialog = dialogRef.current;

        if (isOpen && !dialog.open) {
            dialog.showModal();
            dialog.querySelector("[data-autofocus]")?.focus();
        } else if (!isOpen && dialog.open) {
            dialog.close();

            // The confirmed action may have removed the button that opened the dialog; do not drop focus to the page.
            if (document.activeElement === document.body) {
                document.getElementById(PAGE_TITLE_ID)?.focus();
            }
        }
    }, [isOpen]);

    function handleCancel(event) {
        event.preventDefault();
        onClose();
    }

    function handleNativeClose() {
        // Chrome closes a dialog on a second Esc even when `cancel` was prevented. Let the parent decide instead.
        if (isOpen) {
            dialogRef.current.showModal();
            onClose();
        }
    }

    return (
        <dialog
            ref={dialogRef}
            onCancel={handleCancel}
            onClose={handleNativeClose}
            aria-labelledby={`${id}-title`}
            aria-describedby={description ? `${id}-description` : undefined}
            className="m-auto max-h-[calc(100dvh-(--spacing(8)))] w-[calc(100%-(--spacing(8)))] max-w-dialog overflow-y-auto overscroll-contain rounded-overlay border border-line bg-surface p-5 text-ink shadow-overlay backdrop:bg-scrim open:motion-safe:animate-enter sm:p-6"
        >
            {isOpen ? (
                <>
                    <div className="flex items-start justify-between gap-4">
                        <h2 id={`${id}-title`} className="min-w-0 text-xl wrap-anywhere">{title}</h2>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close dialog"
                            className="-mt-1.5 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-control text-ink-muted transition-colors duration-150 ease-out hover:bg-raised hover:text-ink active:bg-line"
                        >
                            <X className="size-5" aria-hidden="true" />
                        </button>
                    </div>
                    {description ? <p id={`${id}-description`} className="mt-1 text-ink-muted wrap-anywhere">{description}</p> : null}
                    <div className="mt-5">{children}</div>
                </>
            ) : null}
        </dialog>
    );
}
