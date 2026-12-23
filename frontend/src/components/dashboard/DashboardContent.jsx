import { useCallback, useEffect, useState } from "react";
import Button, { ButtonLink } from "../ui/Button";
import Notice from "../ui/Notice";
import PageHeader from "../ui/PageHeader";
import Skeleton from "../ui/Skeleton";
import { describeError } from "../../lib/errors";
import { formatNumber } from "../../lib/format";
import { fetchTotals } from "./totals";

/** The first section of each role holds its primary action. */
const SECTIONS_BY_ROLE = {
    ADMIN: [
        { path: "/users", title: "Users", description: "Change roles and deactivate accounts.", action: "Manage users" },
        { path: "/courses", title: "Courses", description: "See every course, its instructor and its seats.", action: "View courses" },
    ],
    INSTRUCTOR: [
        { path: "/courses", title: "Courses", description: "Create and edit your courses, or take one offline.", action: "Manage courses" },
        { path: "/enrollments", title: "Enrollments", description: "See which students joined each course.", action: "View enrollments" },
    ],
    STUDENT: [
        { path: "/courses", title: "Courses", description: "Read course descriptions and enroll.", action: "Browse courses" },
        { path: "/enrollments", title: "Enrollments", description: "Review your courses or leave one.", action: "View enrollments" },
    ],
};

function Totals({ rows, isLoading }) {
    if (isLoading) {
        return (
            <div role="status" className="mt-5 border-t border-line">
                <span className="sr-only">Loading totals</span>
                {[0, 1].map((row) => (
                    <div key={row} aria-hidden="true" className="flex h-13 items-center justify-between border-b border-line">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-6 w-10" />
                    </div>
                ))}
            </div>
        );
    }

    if (!rows || rows.length === 0) {
        return null;
    }

    return (
        <dl className="mt-5 border-t border-line">
            {rows.map(([label, count]) => (
                <div key={label} className="flex h-13 items-center justify-between gap-4 border-b border-line">
                    <dt>{label}</dt>
                    <dd className="text-xl font-semibold tabular-nums">{formatNumber(count)}</dd>
                </div>
            ))}
        </dl>
    );
}

export default function DashboardContent({ role, onNavigate }) {
    const sections = SECTIONS_BY_ROLE[role] ?? SECTIONS_BY_ROLE.STUDENT;
    const [totals, setTotals] = useState(null);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    const loadTotals = useCallback(async () => {
        setIsLoading(true);
        setError("");
        try {
            setTotals(await fetchTotals(role));
        } catch (loadError) {
            setError(describeError(loadError));
        } finally {
            setIsLoading(false);
        }
    }, [role]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Data fetching on mount is a standard pattern in plain React.
        loadTotals();
    }, [loadTotals]);

    return (
        <>
            <PageHeader title="Dashboard" />

            {error ? (
                <Notice
                    title="Totals did not load"
                    className="mb-8"
                    action={<Button size="sm" onClick={loadTotals}>Load totals again</Button>}
                >
                    {error}
                </Notice>
            ) : null}

            <div className="grid gap-x-16 max-md:gap-y-12 md:grid-cols-2 md:grid-rows-[repeat(4,auto)]">
                {sections.map(({ path, title, description, action }, index) => (
                    <section key={path} aria-labelledby={`section-${title}`} className="flex flex-col md:row-span-4 md:grid md:grid-rows-subgrid">
                        <h2 id={`section-${title}`} className="text-xl">{title}</h2>
                        <p className="mt-1 text-ink-muted">{description}</p>
                        <div><Totals rows={totals?.[path]} isLoading={isLoading} /></div>
                        <ButtonLink
                            to={path}
                            onNavigate={onNavigate}
                            variant={index === 0 ? "primary" : "secondary"}
                            className="mt-5 justify-self-start max-md:self-start"
                        >
                            {action}
                        </ButtonLink>
                    </section>
                ))}
            </div>
        </>
    );
}
