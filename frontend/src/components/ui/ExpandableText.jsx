import { useEffect, useId, useRef, useState } from "react";
import { cn } from "../../lib/cn";

/** Shows two lines, and a toggle only when there is more to read. */
export default function ExpandableText({ text, about, className }) {
    const id = useId();
    const textRef = useRef(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isClipped, setIsClipped] = useState(false);

    useEffect(() => {
        const element = textRef.current;

        if (isOpen) {
            return undefined;
        }

        const observer = new ResizeObserver(() => setIsClipped(element.scrollHeight > element.clientHeight + 1));
        observer.observe(element);
        return () => observer.disconnect();
    }, [isOpen, text]);

    return (
        <div className={className}>
            <p
                ref={textRef}
                id={id}
                dir="auto"
                className={cn("max-w-prose text-left text-ink-muted wrap-anywhere", isOpen ? "whitespace-pre-line" : "line-clamp-2")}
            >
                {text}
            </p>
            {isClipped || isOpen ? (
                <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={id}
                    onClick={() => setIsOpen((prev) => !prev)}
                    className="mt-1 min-h-8 rounded-control text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-hover pointer-coarse:min-h-11"
                >
                    {isOpen ? "Show less" : "Read full description"}
                    <span className="sr-only"> of {about}</span>
                </button>
            ) : null}
        </div>
    );
}
