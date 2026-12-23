import { ApiError } from "../api/client";

/**
 * Says what went wrong and what to do next. `byStatus` overrides the wording for one screen,
 * for example { 404: "This course no longer exists." }.
 */
export function describeError(error, byStatus = {}) {
    if (!(error instanceof ApiError)) {
        return "The server could not be reached. Check your connection and try again.";
    }

    if (byStatus[error.status]) {
        return byStatus[error.status];
    }

    if (error.status === 400) {
        const fieldMessages = Object.values(error.data?.errors ?? {});
        return fieldMessages.length > 0 ? `${fieldMessages.join(". ")}.` : error.message;
    }

    if (error.status === 401) {
        return "Your session has expired. Sign in again to continue.";
    }

    if (error.status === 403) {
        return "Your account does not have permission to do this.";
    }

    if (error.status === 429) {
        return "Too many requests in a short time. Wait a minute, then try again.";
    }

    if (error.status >= 500) {
        return `The server could not handle the request (error ${error.status}). Try again in a few minutes.`;
    }

    return error.message;
}
