import { apiFetch } from "./client";
import { describeError } from "../lib/errors";

function toQuery(params = {}) {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") {
            return;
        }

        query.set(key, String(value));
    });

    const encoded = query.toString();
    return encoded ? `?${encoded}` : "";
}

export function enrollInCourse(courseId) {
    return apiFetch(`/enrollments/${courseId}`, {
        method: "POST",
    });
}

export function unenrollFromCourse(courseId) {
    return apiFetch(`/enrollments/${courseId}`, {
        method: "DELETE",
    });
}

export function fetchMyEnrollments(params = {}) {
    return apiFetch(`/enrollments/my${toQuery(params)}`);
}

export function fetchCourseEnrollments(courseId, params = {}) {
    return apiFetch(`/enrollments/${courseId}${toQuery(params)}`);
}

export function mapEnrollmentError(error, byStatus = {}) {
    return describeError(error, {
        404: "The course or enrollment no longer exists. Reload the page to see the current list.",
        409: "You are already enrolled in this course.",
        ...byStatus,
    });
}
