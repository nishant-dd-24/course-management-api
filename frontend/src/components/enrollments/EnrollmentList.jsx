import Button from "../ui/Button";
import Table from "../ui/Table";

/** A student's own courses. `titles` maps course ids to titles; the enrollment API only returns ids. */
export function StudentEnrollments({ enrollments, titles, onUnenroll }) {
    return (
        <ul className="border-t border-line">
            {enrollments.map((enrollment) => {
                const title = titles.get(enrollment.courseId);
                const name = title ?? `Course ${enrollment.courseId}`;

                return (
                    <li key={enrollment.id} className="flex flex-wrap items-center justify-between gap-x-10 gap-y-3 border-b border-line py-5">
                        <div className="min-w-0 flex-1 basis-60">
                            <h2 dir="auto" className="text-left text-lg wrap-anywhere">{name}</h2>
                            <p className="mt-1 text-sm text-ink-muted tabular-nums">
                                {title ? `Course ID ${enrollment.courseId}` : "Title not available. The course may have been deactivated."}
                            </p>
                        </div>
                        <Button size="sm" onClick={() => onUnenroll(enrollment, name)}>
                            Unenroll<span className="sr-only"> from {name}</span>
                        </Button>
                    </li>
                );
            })}
        </ul>
    );
}

const ROSTER_COLUMNS = [{ label: "Student ID" }, { label: "Enrollment ID" }];

export function CourseRoster({ enrollments, courseTitle }) {
    return (
        <Table caption={`Students enrolled in ${courseTitle}`} columns={ROSTER_COLUMNS} className="max-w-roster">
            {enrollments.map((enrollment) => (
                <tr key={enrollment.id} role="row" className="border-b border-line tabular-nums">
                    <td role="cell" className="py-3 pr-6 font-semibold">{enrollment.studentId}</td>
                    <td role="cell" className="py-3 text-ink-muted">{enrollment.id}</td>
                </tr>
            ))}
        </Table>
    );
}
