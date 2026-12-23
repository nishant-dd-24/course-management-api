import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { enrollInCourse, mapEnrollmentError } from "../../api/enrollments";
import Button from "../ui/Button";

export default function EnrollButton({ course, isEnrolled, onEnrolled, onError }) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const statusRef = useRef(null);
    const hasJustEnrolled = useRef(false);

    useEffect(() => {
        // The button that had focus is gone, so keep the keyboard position on the text that replaced it.
        if (isEnrolled && hasJustEnrolled.current) {
            hasJustEnrolled.current = false;
            statusRef.current?.focus();
        }
    }, [isEnrolled]);

    async function handleEnroll() {
        setIsSubmitting(true);
        try {
            const enrollment = await enrollInCourse(course.id);
            hasJustEnrolled.current = true;
            onEnrolled?.(enrollment);
        } catch (actionError) {
            onError?.(course, mapEnrollmentError(actionError, {
                400: "The last seat has been taken. Choose another course, or check again later.",
            }));
        } finally {
            setIsSubmitting(false);
        }
    }

    if (isEnrolled) {
        return (
            <p ref={statusRef} tabIndex={-1} className="inline-flex min-h-9 items-center gap-1.5 rounded-control text-sm font-semibold text-success">
                <Check className="size-4" aria-hidden="true" />
                Enrolled
            </p>
        );
    }

    return (
        <Button size="sm" onClick={handleEnroll} isLoading={isSubmitting}>
            Enroll<span className="sr-only"> in {course.title}</span>
        </Button>
    );
}
