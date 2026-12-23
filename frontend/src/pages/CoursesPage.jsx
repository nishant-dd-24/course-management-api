import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    createCourse,
    activateCourse,
    fetchActiveCourses,
    fetchAllCourses,
    fetchMyCourses,
    deactivateCourse,
    updateCourse,
} from "../api/courses";
import { fetchMyEnrollments, mapEnrollmentError } from "../api/enrollments";
import CourseForm from "../components/courses/CourseForm";
import CourseList from "../components/courses/CourseList";
import { useAuth } from "../auth/AuthContext";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Modal from "../components/ui/Modal";
import Notice from "../components/ui/Notice";
import PageHeader from "../components/ui/PageHeader";
import Pagination from "../components/ui/Pagination";
import { SkeletonRows } from "../components/ui/Skeleton";
import { useToast } from "../components/ui/ToastContext";
import { describeError } from "../lib/errors";
import { formatCount } from "../lib/format";
import { Plus } from "lucide-react";

const PAGE_SIZE = 6;
const ENROLLMENT_SYNC_PAGE_SIZE = 50;

function mapApiError(error) {
    return describeError(error, { 404: "This course no longer exists. Reload the page to see the current list." });
}

function summarize(role, total) {
    if (role === "STUDENT") return formatCount(total, "active course");
    if (role === "INSTRUCTOR") return `You own ${formatCount(total, "course")}`;
    return formatCount(total, "course");
}

export default function CoursesPage({ onNavigate }) {
    const { currentUser } = useAuth();
    const role = currentUser?.role ?? "STUDENT";
    const toast = useToast();

    const [coursesPage, setCoursesPage] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [syncError, setSyncError] = useState("");
    const [page, setPage] = useState(0);
    const [editor, setEditor] = useState(null);
    const [submitError, setSubmitError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [enrolledCourseIds, setEnrolledCourseIds] = useState(() => new Set());
    const [isConfirmingDiscard, setIsConfirmingDiscard] = useState(false);
    const [courseToDeactivate, setCourseToDeactivate] = useState(null);
    const [statusChangingId, setStatusChangingId] = useState(null);
    const isFormDirty = useRef(false);

    // Without a sort order the database may reorder rows after an update, so pages could repeat or skip courses.
    const query = useMemo(() => ({ page, size: PAGE_SIZE, sortBy: "ID" }), [page]);

    const loadCourses = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");
        try {
            let data;
            if (role === "INSTRUCTOR") {
                data = await fetchMyCourses(query);
            } else if (role === "ADMIN") {
                data = await fetchAllCourses(query);
            } else {
                data = await fetchActiveCourses(query);
            }
            setCoursesPage(data);
        } catch (error) {
            setLoadError(describeError(error));
        } finally {
            setIsLoading(false);
        }
    }, [role, query]);

    const syncStudentEnrollments = useCallback(async () => {
        if (role !== "STUDENT") return;
        setSyncError("");
        try {
            const enrollmentPage = await fetchMyEnrollments({ page: 0, size: ENROLLMENT_SYNC_PAGE_SIZE });
            const next = new Set((enrollmentPage?.content ?? []).map((item) => item.courseId));
            setEnrolledCourseIds(next);
        } catch (error) {
            setSyncError(mapEnrollmentError(error));
        }
    }, [role]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Data fetching on mount is a standard pattern in plain React.
        loadCourses();
    }, [loadCourses]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Data fetching on mount is a standard pattern in plain React.
        syncStudentEnrollments();
    }, [syncStudentEnrollments]);

    const handleDirtyChange = useCallback((isDirty) => {
        isFormDirty.current = isDirty;
    }, []);

    function openEditor(nextEditor) {
        isFormDirty.current = false;
        setIsConfirmingDiscard(false);
        setSubmitError("");
        setEditor(nextEditor);
    }

    function closeEditor() {
        setIsConfirmingDiscard(false);
        setSubmitError("");
        setEditor(null);
    }

    function requestCloseEditor() {
        if (isSubmitting) return;

        if (isFormDirty.current) {
            setIsConfirmingDiscard(true);
        } else {
            closeEditor();
        }
    }

    async function handleCreateCourse(payload) {
        setIsSubmitting(true);
        setSubmitError("");
        try {
            await createCourse(payload);
            closeEditor();
            toast.success("Course created", `Students can now enroll in "${payload.title}".`);
            await loadCourses();
        } catch (submitErr) {
            setSubmitError(mapApiError(submitErr));
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleUpdateCourse(payload) {
        if (!editor?.course?.id) return;
        setIsSubmitting(true);
        setSubmitError("");
        try {
            await updateCourse(editor.course.id, payload);
            closeEditor();
            toast.success("Changes saved", `"${payload.title}" is up to date.`);
            await loadCourses();
        } catch (submitErr) {
            setSubmitError(mapApiError(submitErr));
        } finally {
            setIsSubmitting(false);
        }
    }

    async function changeCourseStatus(course) {
        const isActive = !course.isActive;
        setStatusChangingId(course.id);

        try {
            await (isActive ? activateCourse(course.id) : deactivateCourse(course.id));
            setCoursesPage((prev) => {
                if (!prev) return prev;
                return {
                    ...prev,
                    content: (prev.content ?? []).map((item) => (item.id === course.id ? { ...item, isActive } : item)),
                };
            });
            toast.success(
                isActive ? "Course activated" : "Course deactivated",
                isActive ? `Students can enroll in "${course.title}" again.` : `Students no longer see "${course.title}".`
            );
        } catch (error) {
            toast.error(isActive ? "Course not activated" : "Course not deactivated", mapApiError(error));
        } finally {
            setStatusChangingId(null);
            setCourseToDeactivate(null);
        }
    }

    /** Activating is harmless and easy to reverse, so only deactivating asks first. */
    function handleToggleCourseStatus(course) {
        if (course.isActive) {
            setCourseToDeactivate(course);
        } else {
            changeCourseStatus(course);
        }
    }

    function handleEnrollSuccess(course) {
        toast.success("Enrolled", `You have a seat in "${course.title}".`);
        setEnrolledCourseIds((prev) => {
            const next = new Set(prev);
            next.add(course.id);
            return next;
        });

        setCoursesPage((prev) => {
            if (!prev) return prev;
            return {
                ...prev,
                content: (prev.content ?? []).map((item) => {
                    if (item.id !== course.id) return item;
                    return {
                        ...item,
                        availableSeats: Math.max((item.availableSeats ?? 0) - 1, 0),
                    };
                }),
            };
        });
    }

    function handleEnrollError(course, message) {
        toast.error(`Not enrolled in "${course.title}"`, message);
    }

    const courses = coursesPage?.content ?? [];
    const openCreateForm = () => openEditor({ mode: "create", course: null });

    const emptyState = role === "INSTRUCTOR"
        ? {
            title: "No courses yet",
            description: "Courses you create are listed here. Add a title, a description and a seat limit, and students can enroll right away.",
            actionLabel: "Create course",
            onAction: openCreateForm,
        }
        : role === "STUDENT"
            ? {
                title: "No active courses",
                description: "Courses are listed here once an instructor activates them. Check again later, or look at the courses you already joined.",
                actionLabel: "View enrollments",
                actionVariant: "secondary",
                onAction: () => onNavigate?.("/enrollments"),
            }
            : {
                title: "No courses yet",
                description: "Courses are listed here once an instructor creates one. To add an instructor, change an account's role.",
                actionLabel: "Manage users",
                actionVariant: "secondary",
                onAction: () => onNavigate?.("/users"),
            };

    return (
        <>
            <PageHeader
                title="Courses"
                summary={coursesPage?.totalElements > 0 ? summarize(role, coursesPage.totalElements) : null}
                actions={role === "INSTRUCTOR" && courses.length > 0 ? (
                    <Button variant="primary" onClick={openCreateForm}>
                        <Plus className="size-4" aria-hidden="true" />
                        Create course
                    </Button>
                ) : null}
            />

            <Modal
                isOpen={Boolean(editor)}
                onClose={requestCloseEditor}
                title={editor?.mode === "edit" ? "Edit course" : "Create course"}
            >
                {editor ? (
                    <CourseForm
                        mode={editor.mode}
                        initialValues={editor.course}
                        isSubmitting={isSubmitting}
                        submitError={submitError}
                        onSubmit={editor.mode === "edit" ? handleUpdateCourse : handleCreateCourse}
                        onCancel={requestCloseEditor}
                        onDirtyChange={handleDirtyChange}
                        isConfirmingDiscard={isConfirmingDiscard}
                        onKeepEditing={() => setIsConfirmingDiscard(false)}
                        onDiscard={closeEditor}
                    />
                ) : null}
            </Modal>

            <ConfirmDialog
                request={courseToDeactivate && {
                    title: "Deactivate this course?",
                    description: `Students will no longer see "${courseToDeactivate.title}" or be able to enroll, and its enrollment list is hidden. You can activate it again at any time.`,
                    confirmLabel: "Deactivate course",
                }}
                isBusy={statusChangingId !== null}
                onConfirm={() => changeCourseStatus(courseToDeactivate)}
                onCancel={() => setCourseToDeactivate(null)}
            />

            {syncError ? (
                <Notice
                    tone="warning"
                    title="Your enrollments did not load"
                    className="mb-6"
                    action={<Button size="sm" onClick={syncStudentEnrollments}>Check enrollments again</Button>}
                >
                    Courses you already joined may still show an Enroll button. {syncError}
                </Notice>
            ) : null}

            {loadError ? (
                <Notice
                    title="Courses did not load"
                    action={<Button size="sm" onClick={loadCourses}>Load courses again</Button>}
                >
                    {loadError}
                </Notice>
            ) : isLoading ? (
                <SkeletonRows rows={PAGE_SIZE} label="Loading courses" />
            ) : (
                <CourseList
                    courses={courses}
                    role={role}
                    enrolledCourseIds={enrolledCourseIds}
                    statusChangingId={statusChangingId}
                    emptyState={emptyState}
                    onNavigate={onNavigate}
                    onEdit={(course) => openEditor({ mode: "edit", course })}
                    onToggleStatus={handleToggleCourseStatus}
                    onEnroll={handleEnrollSuccess}
                    onEnrollError={handleEnrollError}
                />
            )}

            {loadError ? null : (
                <Pagination pageData={coursesPage} isLoading={isLoading} onChange={setPage} label="Course pages" />
            )}
        </>
    );
}
