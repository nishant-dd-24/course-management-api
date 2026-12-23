import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "../../lib/cn";

const tones = {
    danger: { icon: XCircle, box: "border-danger bg-danger-soft", accent: "text-danger" },
    success: { icon: CheckCircle2, box: "border-success bg-success-soft", accent: "text-success" },
    warning: { icon: AlertTriangle, box: "border-warning bg-warning-soft", accent: "text-warning" },
};

/** A message that stays on the page, next to what it is about. `action` is usually a retry button. */
export default function Notice({ tone = "danger", title, action, className, children }) {
    const { icon: Icon, box, accent } = tones[tone];

    return (
        <div
            role={tone === "danger" ? "alert" : "status"}
            className={cn("flex flex-wrap items-start gap-x-4 gap-y-3 rounded-control border px-4 py-3 text-sm", box, className)}
        >
            <div className="flex min-w-0 flex-1 basis-60 items-start gap-3">
                <Icon className={cn("mt-0.5 size-4 shrink-0", accent)} aria-hidden="true" />
                <div className="min-w-0 max-w-prose wrap-anywhere">
                    {title ? <p className="font-semibold">{title}</p> : null}
                    {children ? <p>{children}</p> : null}
                </div>
            </div>
            {action}
        </div>
    );
}
