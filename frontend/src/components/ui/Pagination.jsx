import Button from "./Button";
import { PAGE_TITLE_ID } from "./PageHeader";
import { formatNumber } from "../../lib/format";

/** `pageData` is the API's page envelope. `onChange` receives the next zero-based page number. */
export default function Pagination({ pageData, isLoading, onChange, label }) {
    if (!pageData || pageData.totalPages <= 1) {
        return null;
    }

    function goTo(page) {
        onChange(page);
        document.getElementById(PAGE_TITLE_ID)?.focus();
    }

    return (
        <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3 pt-5">
            <p className="text-sm text-ink-muted tabular-nums">
                Page {formatNumber(pageData.pageNumber + 1)} of {formatNumber(pageData.totalPages)}
            </p>
            <div className="flex gap-2">
                <Button size="sm" onClick={() => goTo(pageData.pageNumber - 1)} disabled={isLoading || !pageData.hasPrevious}>
                    Previous page
                </Button>
                <Button size="sm" onClick={() => goTo(pageData.pageNumber + 1)} disabled={isLoading || !pageData.hasNext}>
                    Next page
                </Button>
            </div>
        </nav>
    );
}
