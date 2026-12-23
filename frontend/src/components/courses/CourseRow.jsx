import EnrollButton from "./EnrollButton";
import Badge from "../ui/Badge";
import Button, { ButtonLink } from "../ui/Button";
import ExpandableText from "../ui/ExpandableText";
import { formatCount, formatNumber } from "../../lib/format";

function Seats({ course, isFull }) {
    return (
        <p className="text-sm text-ink-muted tabular-nums">
            <span className="text-lg font-semibold text-ink">{isFull ? "Full" : formatNumber(course.availableSeats)}</span>
            {isFull ? `, ${formatCount(course.maxSeats, "seat")}` : ` of ${formatNumber(course.maxSeats)} seats free`}
        </p>
    );
}

export default function CourseRow({
    course,
    role,
    isStatusChanging,
    onNavigate,
    onEdit,
    onToggleStatus,
    onEnroll,
    onEnrollError,
    isEnrolled,
}) {
    const isFull = Number(course.availableSeats ?? 0) <= 0;

    return (
        <li className="grid gap-x-10 gap-y-4 border-b border-line py-5 lg:col-span-full lg:grid-cols-subgrid">
            <div className="min-w-0">
                <h2 dir="auto" className="text-left text-lg wrap-anywhere">{course.title}</h2>
                <ExpandableText text={course.description} about={course.title} className="mt-1" />
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 lg:flex-col lg:items-end lg:text-right">
                <Seats course={course} isFull={isFull} />
                {role === "INSTRUCTOR" ? null : (
                    <p className="text-sm text-ink-muted tabular-nums">Instructor ID {course.instructorId}</p>
                )}
                {role === "STUDENT" ? null : (
                    course.isActive ? <p className="text-sm text-ink-muted">Active</p> : <Badge variant="warning">Inactive</Badge>
                )}
            </div>

            {role === "STUDENT" && (isEnrolled || !isFull) ? (
                <div className="lg:text-right">
                    <EnrollButton
                        course={course}
                        isEnrolled={isEnrolled}
                        onEnrolled={() => onEnroll?.(course)}
                        onError={onEnrollError}
                    />
                </div>
            ) : null}

            {role === "INSTRUCTOR" ? (
                <div className="-mx-3 flex flex-wrap items-start lg:mx-0 lg:justify-end">
                    <ButtonLink
                        to={`/enrollments?courseId=${encodeURIComponent(String(course.id))}`}
                        onNavigate={onNavigate}
                        variant="quiet"
                        size="sm"
                    >
                        Enrollments<span className="sr-only"> in {course.title}</span>
                    </ButtonLink>
                    <Button variant="quiet" size="sm" onClick={() => onEdit(course)}>
                        Edit<span className="sr-only"> {course.title}</span>
                    </Button>
                    <Button variant="quiet" size="sm" isLoading={isStatusChanging} onClick={() => onToggleStatus(course)}>
                        {course.isActive ? "Deactivate" : "Activate"}
                        <span className="sr-only"> {course.title}</span>
                    </Button>
                </div>
            ) : null}
        </li>
    );
}
