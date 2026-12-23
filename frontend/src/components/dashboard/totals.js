import { apiFetch } from "../../api/client";
import { fetchActiveCourses, fetchAllCourses, fetchMyCourses } from "../../api/courses";
import { fetchMyEnrollments } from "../../api/enrollments";

// The API has no totals endpoint, so counts come from the page envelope of the list endpoints.
const COUNT_ONLY = { page: 0, size: 1 };
const LARGEST_PAGE = { page: 0, size: 50 };

function sum(items, pick) {
    return items.reduce((total, item) => total + Number(pick(item) ?? 0), 0);
}

async function adminTotals() {
    const [users, activeUsers, courses, activeCourses] = await Promise.all([
        apiFetch("/users?page=0&size=1"),
        apiFetch("/users?page=0&size=1&isActive=true"),
        fetchAllCourses(COUNT_ONLY),
        fetchAllCourses({ ...COUNT_ONLY, isActive: true }),
    ]);

    return {
        "/users": [
            ["Active accounts", activeUsers.totalElements],
            ["Deactivated accounts", users.totalElements - activeUsers.totalElements],
        ],
        "/courses": [
            ["Active courses", activeCourses.totalElements],
            ["Inactive courses", courses.totalElements - activeCourses.totalElements],
        ],
    };
}

async function instructorTotals() {
    const courses = await fetchMyCourses(LARGEST_PAGE);

    // Sums over one page would be wrong for someone with more courses than fit on it.
    if (courses.totalPages > 1) {
        return { "/courses": [["Your courses", courses.totalElements]], "/enrollments": [] };
    }

    const active = courses.content.filter((course) => course.isActive);

    return {
        "/courses": [
            ["Active courses", active.length],
            ["Inactive courses", courses.content.length - active.length],
        ],
        "/enrollments": [
            ["Seats taken in active courses", sum(active, (course) => course.maxSeats - course.availableSeats)],
            ["Seats still free", sum(active, (course) => course.availableSeats)],
        ],
    };
}

async function studentTotals() {
    const [courses, enrollments] = await Promise.all([
        fetchActiveCourses(LARGEST_PAGE),
        fetchMyEnrollments(COUNT_ONLY),
    ]);

    const courseTotals = [["Active courses", courses.totalElements]];

    if (courses.totalPages <= 1) {
        courseTotals.push(["With free seats", courses.content.filter((course) => course.availableSeats > 0).length]);
    }

    return {
        "/courses": courseTotals,
        "/enrollments": [["Courses you are enrolled in", enrollments.totalElements]],
    };
}

/** Returns { [path]: [[label, count], ...] } for the sections on the dashboard. */
export function fetchTotals(role) {
    if (role === "ADMIN") return adminTotals();
    if (role === "INSTRUCTOR") return instructorTotals();
    return studentTotals();
}
