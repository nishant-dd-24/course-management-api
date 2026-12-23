import CourseRow from "./CourseRow";
import EmptyState from "../ui/EmptyState";
import { cn } from "../../lib/cn";

export default function CourseList({ courses, role, enrolledCourseIds, statusChangingId, emptyState, ...rowProps }) {
    if (courses.length === 0) {
        return <EmptyState {...emptyState} />;
    }

    return (
        <ul
            className={cn(
                "border-t border-line lg:grid",
                role === "ADMIN" ? "lg:grid-cols-[minmax(0,1fr)_auto]" : "lg:grid-cols-[minmax(0,1fr)_auto_auto]"
            )}
        >
            {courses.map((course) => (
                <CourseRow
                    key={course.id}
                    course={course}
                    role={role}
                    isEnrolled={enrolledCourseIds.has(course.id)}
                    isStatusChanging={statusChangingId === course.id}
                    {...rowProps}
                />
            ))}
        </ul>
    );
}
