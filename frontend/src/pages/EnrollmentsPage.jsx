import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchActiveCourses, fetchMyCourses } from "../api/courses";
import {
    fetchCourseEnrollments,
    fetchMyEnrollments,
    mapEnrollmentError,
    unenrollFromCourse,
} from "../api/enrollments";
import { CourseRoster, StudentEnrollments } from "../components/enrollments/EnrollmentList";
import { useAuth } from "../auth/AuthContext";
import Button, { ButtonLink } from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import { SelectField } from "../components/ui/Field";
import Notice from "../components/ui/Notice";
import PageHeader from "../components/ui/PageHeader";
import Pagination from "../components/ui/Pagination";
import { SkeletonRows } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/ToastContext";
import { formatCount } from "../lib/format";

const PAGE_SIZE = 10;
// Without a sort order the database may reorder rows after an update, so pages could repeat or skip entries.
const SORT_ORDER = { sortBy: "ID" };
const COURSE_LOOKUP = { page: 0, size: 50, ...SORT_ORDER };

export default function EnrollmentsPage({ onNavigate, search = "" }) {
    const { currentUser } = useAuth();
    const role = currentUser?.role ?? "STUDENT";

    if (role === "ADMIN") {
        return <AdminEnrollments onNavigate={onNavigate} />;
    }

    return role === "INSTRUCTOR"
        ? <InstructorEnrollments onNavigate={onNavigate} search={search} />
        : <MyEnrollments onNavigate={onNavigate} />;
}

function AdminEnrollments({ onNavigate }) {
    return (
        <>
            <PageHeader title="Enrollments" />
            <EmptyState
                title="Admins cannot see enrollments"
                description="Only the student and the course's instructor can. The Courses page shows how many seats are taken in each course."
                actionLabel="View courses"
                onAction={() => onNavigate?.("/courses")}
            />
        </>
    );
}

function MyEnrollments({ onNavigate }) {
    const toast = useToast();
    const [page, setPage] = useState(0);
    const [enrollmentsPage, setEnrollmentsPage] = useState(null);
    const [titles, setTitles] = useState(() => new Map());
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [toUnenroll, setToUnenroll] = useState(null);
    const [isUnenrolling, setIsUnenrolling] = useState(false);

    const loadEnrollments = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");
        try {
            const [enrollments, courses] = await Promise.all([
                fetchMyEnrollments({ page, size: PAGE_SIZE, ...SORT_ORDER }),
                // Titles are a convenience: without them the list still works with course ids.
                fetchActiveCourses(COURSE_LOOKUP).catch(() => null),
            ]);
            setEnrollmentsPage(enrollments);
            setTitles(new Map((courses?.content ?? []).map((course) => [course.id, course.title])));
        } catch (error) {
            setLoadError(mapEnrollmentError(error));
        } finally {
            setIsLoading(false);
        }
    }, [page]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Data fetching on mount is a standard pattern in plain React.
        loadEnrollments();
    }, [loadEnrollments]);

    async function handleUnenroll() {
        const { enrollment, name } = toUnenroll;
        setIsUnenrolling(true);
        try {
            await unenrollFromCourse(enrollment.courseId);
            toast.success("Unenrolled", `You left "${name}".`);

            const remaining = enrollmentsPage.content.filter((item) => item.id !== enrollment.id);

            if (remaining.length === 0 && page > 0) {
                setPage(page - 1);
            } else {
                setEnrollmentsPage((prev) => ({
                    ...prev,
                    content: remaining,
                    numberOfElements: remaining.length,
                    totalElements: Math.max(prev.totalElements - 1, 0),
                }));
            }
        } catch (error) {
            toast.error(`Still enrolled in "${name}"`, mapEnrollmentError(error));
        } finally {
            setIsUnenrolling(false);
            setToUnenroll(null);
        }
    }

    const enrollments = enrollmentsPage?.content ?? [];

    return (
        <>
            <PageHeader
                title="Enrollments"
                summary={enrollmentsPage?.totalElements > 0 ? `You are enrolled in ${formatCount(enrollmentsPage.totalElements, "course")}` : null}
            />

            <ConfirmDialog
                request={toUnenroll && {
                    title: "Unenroll from this course?",
                    description: `Your seat in "${toUnenroll.name}" becomes free for someone else. If the course fills up, you cannot get it back.`,
                    confirmLabel: "Unenroll",
                }}
                isBusy={isUnenrolling}
                onConfirm={handleUnenroll}
                onCancel={() => setToUnenroll(null)}
            />

            {loadError ? (
                <Notice
                    title="Enrollments did not load"
                    action={<Button size="sm" onClick={loadEnrollments}>Load enrollments again</Button>}
                >
                    {loadError}
                </Notice>
            ) : isLoading ? (
                <SkeletonRows rows={3} hasText={false} label="Loading enrollments" />
            ) : enrollments.length === 0 ? (
                <EmptyState
                    title="No enrollments yet"
                    description="Courses you enroll in are listed here."
                    actionLabel="Browse courses"
                    onAction={() => onNavigate?.("/courses")}
                />
            ) : (
                <StudentEnrollments
                    enrollments={enrollments}
                    titles={titles}
                    onUnenroll={(enrollment, name) => setToUnenroll({ enrollment, name })}
                />
            )}

            {loadError ? null : (
                <Pagination pageData={enrollmentsPage} isLoading={isLoading} onChange={setPage} label="Enrollment pages" />
            )}
        </>
    );
}

function InstructorEnrollments({ onNavigate, search }) {
    const [courses, setCourses] = useState(null);
    const [coursesError, setCoursesError] = useState("");

    const loadCourses = useCallback(async () => {
        setCoursesError("");
        try {
            const response = await fetchMyCourses(COURSE_LOOKUP);
            setCourses(response?.content ?? []);
        } catch (error) {
            setCoursesError(mapEnrollmentError(error));
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Data fetching on mount is a standard pattern in plain React.
        loadCourses();
    }, [loadCourses]);

    // The URL holds the selection, so links from the Courses page, reloads and bookmarks all open the same course.
    const requestedId = useMemo(() => new URLSearchParams(search).get("courseId"), [search]);
    const selectedCourse = courses?.find((course) => String(course.id) === requestedId) ?? courses?.[0];

    return (
        <>
            <PageHeader title="Enrollments" />

            {coursesError ? (
                <Notice
                    title="Your courses did not load"
                    action={<Button size="sm" onClick={loadCourses}>Load courses again</Button>}
                >
                    {coursesError}
                </Notice>
            ) : !courses ? (
                <SkeletonRows rows={3} hasText={false} label="Loading your courses" />
            ) : !selectedCourse ? (
                <EmptyState
                    title="No courses yet"
                    description="Create a course first. Students who enroll in it are listed here."
                    actionLabel="Go to courses"
                    onAction={() => onNavigate?.("/courses")}
                />
            ) : (
                <>
                    <SelectField
                        label="Course"
                        className="mb-8 max-w-roster"
                        value={String(selectedCourse.id)}
                        onChange={(event) => {
                            onNavigate?.(`/enrollments?courseId=${encodeURIComponent(event.target.value)}`, { replace: true });
                        }}
                    >
                        {courses.map((course) => (
                            <option key={course.id} value={course.id}>
                                {course.isActive ? course.title : `Inactive: ${course.title}`}
                            </option>
                        ))}
                    </SelectField>

                    {selectedCourse.isActive ? (
                        <Roster key={selectedCourse.id} course={selectedCourse} />
                    ) : (
                        <div className="border-y border-line py-10">
                            <h2 className="text-xl">This course is inactive</h2>
                            <p className="mt-2 max-w-prose text-ink-muted">
                                Enrollments are only listed for active courses. Activate it on the Courses page to see who enrolled.
                            </p>
                            <ButtonLink to="/courses" onNavigate={onNavigate} variant="primary" className="mt-5">
                                Go to courses
                            </ButtonLink>
                        </div>
                    )}
                </>
            )}
        </>
    );
}

function Roster({ course }) {
    const [page, setPage] = useState(0);
    const [rosterPage, setRosterPage] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const loadRoster = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");
        try {
            // Without isActive the API also returns students who have since left the course.
            setRosterPage(await fetchCourseEnrollments(course.id, { page, size: PAGE_SIZE, isActive: true, ...SORT_ORDER }));
        } catch (error) {
            setLoadError(mapEnrollmentError(error));
        } finally {
            setIsLoading(false);
        }
    }, [course.id, page]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Data fetching on mount is a standard pattern in plain React.
        loadRoster();
    }, [loadRoster]);

    if (loadError) {
        return (
            <Notice
                title="Enrollments did not load"
                action={<Button size="sm" onClick={loadRoster}>Load enrollments again</Button>}
            >
                {loadError}
            </Notice>
        );
    }

    if (!isLoading && rosterPage.content.length === 0) {
        return (
            <EmptyState
                title="No students yet"
                description="Nobody is enrolled in this course. Students are listed here as soon as they enroll."
            />
        );
    }

    return (
        <div className="max-w-roster">
            {isLoading ? (
                <SkeletonRows rows={5} hasText={false} label="Loading enrollments" />
            ) : (
                <>
                    <p className="mb-3 text-ink-muted tabular-nums">
                        {formatCount(rosterPage.totalElements, "student")} enrolled
                    </p>
                    <CourseRoster enrollments={rosterPage.content} courseTitle={course.title} />
                </>
            )}
            <Pagination pageData={rosterPage} isLoading={isLoading} onChange={setPage} label="Enrollment pages" />
        </div>
    );
}
