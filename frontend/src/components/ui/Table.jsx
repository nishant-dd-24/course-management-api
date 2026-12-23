import { cn } from "../../lib/cn";

/**
 * A ruled table. With `isStacked`, rows turn into blocks below the `md` breakpoint, so no column is hidden
 * behind a sideways scroll. The explicit roles keep table semantics when the display value changes.
 */
export default function Table({ caption, columns, isStacked = false, className, children }) {
    return (
        <table role="table" className={cn("w-full border-t border-line text-left", isStacked && "max-md:block", className)}>
            <caption className="sr-only">{caption}</caption>
            <thead role="rowgroup" className={cn(isStacked && "max-md:sr-only")}>
                <tr role="row" className="border-b border-line text-sm text-ink-muted">
                    {columns.map(({ label, className: columnClassName }) => (
                        <th key={label} role="columnheader" scope="col" className={cn("py-3 pr-6 font-semibold last:pr-0", columnClassName)}>
                            {label}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody role="rowgroup" className={cn(isStacked && "max-md:block")}>{children}</tbody>
        </table>
    );
}
