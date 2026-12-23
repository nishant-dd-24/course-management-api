import { useDocumentTitle } from "../../lib/useDocumentTitle";

export const PAGE_TITLE_ID = "page-title";

/** `summary` is a fact about the page, such as a count. Leave it out rather than restating the title. */
export default function PageHeader({ title, summary, actions }) {
    useDocumentTitle(title);

    return (
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 pb-6">
            <div className="min-w-0">
                <h1 id={PAGE_TITLE_ID} tabIndex={-1} className="text-2xl">{title}</h1>
                {summary ? <p className="mt-1 text-ink-muted tabular-nums">{summary}</p> : null}
            </div>
            {actions}
        </div>
    );
}
