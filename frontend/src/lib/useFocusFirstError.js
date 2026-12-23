import { useEffect, useRef } from "react";

/** After a failed submit, focuses the first invalid control in the form. Returns [formRef, requestFocus]. */
export function useFocusFirstError(errors) {
    const formRef = useRef(null);
    const isRequested = useRef(false);

    useEffect(() => {
        if (isRequested.current) {
            isRequested.current = false;
            formRef.current?.querySelector("[aria-invalid='true']")?.focus();
        }
    }, [errors]);

    return [formRef, () => { isRequested.current = true; }];
}
