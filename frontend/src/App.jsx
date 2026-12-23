import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useAuth } from "./auth/AuthContext";
import CoursesPage from "./pages/CoursesPage";
import Dashboard from "./pages/Dashboard";
import EnrollmentsPage from "./pages/EnrollmentsPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Users from "./pages/Users";
import AppShell from "./components/ui/AppShell";
import { ButtonLink } from "./components/ui/Button";
import PageHeader from "./components/ui/PageHeader";
import Skeleton, { SkeletonRows } from "./components/ui/Skeleton";

const DASHBOARD_PATH = "/dashboard";
const LOGIN_PATH = "/login";
const REGISTER_PATH = "/register";
const PROTECTED_PREFIXES = ["/dashboard", "/courses", "/enrollments", "/users"];

function subscribeToLocation(callback) {
    window.addEventListener("popstate", callback);
    return () => window.removeEventListener("popstate", callback);
}

function getLocationSnapshot() {
    return `${window.location.pathname}${window.location.search}`;
}

function isProtectedPath(pathname) {
    return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function normalizeRedirect(rawRedirect) {
    if (!rawRedirect || !rawRedirect.startsWith("/")) {
        return DASHBOARD_PATH;
    }

    if (
        rawRedirect === LOGIN_PATH
        || rawRedirect.startsWith(`${LOGIN_PATH}?`)
        || rawRedirect === REGISTER_PATH
        || rawRedirect.startsWith(`${REGISTER_PATH}?`)
    ) {
        return DASHBOARD_PATH;
    }

    return rawRedirect;
}

function buildLoginNotice(search) {
    const params = new URLSearchParams(search);

    if (params.get("registered") !== "1") {
        return "";
    }

    const email = params.get("email");

    if (email) {
        return `Account created for ${email}. Sign in to continue.`;
    }

    return "Account created. Sign in to continue.";
}

/** Stands in for the signed-in layout while the stored session is checked. */
function SessionSkeleton() {
    return (
        <>
            <div aria-hidden="true" className="border-b border-line bg-surface">
                <div className="mx-auto flex h-17 w-full max-w-page items-center gap-3 px-4 md:px-8">
                    <Skeleton className="size-9" />
                    <Skeleton className="h-5 w-48" />
                </div>
            </div>
            <main className="mx-auto w-full max-w-page px-4 pt-8 pb-16 md:px-8">
                <h1 className="sr-only">Course Management</h1>
                <Skeleton className="mb-6 h-10 w-56" />
                <SkeletonRows rows={3} label="Checking your session" />
            </main>
        </>
    );
}

function PageMessage({ title, message, onNavigate }) {
    return (
        <>
            <PageHeader title={title} />
            <div className="border-y border-line py-10">
                <p className="max-w-prose text-ink-muted">{message}</p>
                <ButtonLink to={DASHBOARD_PATH} onNavigate={onNavigate} variant="primary" className="mt-5">
                    Go to dashboard
                </ButtonLink>
            </div>
        </>
    );
}

function SignedInPage({ location, user, onNavigate }) {
    if (location.pathname === DASHBOARD_PATH) {
        return <Dashboard user={user} onNavigate={onNavigate} />;
    }

    if (location.pathname === "/users") {
        if (user?.role !== "ADMIN") {
            return (
                <PageMessage
                    title="Only admins can manage users"
                    message="Your account does not have the admin role. An existing admin can change it on the Users page."
                    onNavigate={onNavigate}
                />
            );
        }

        return <Users />;
    }

    if (location.pathname === "/courses") {
        return <CoursesPage onNavigate={onNavigate} />;
    }

    if (location.pathname === "/enrollments") {
        return <EnrollmentsPage onNavigate={onNavigate} search={location.search} />;
    }

    return (
        <PageMessage
            title="Page not found"
            message="No page exists at this address. Check the link for typing mistakes, or use the menu above."
            onNavigate={onNavigate}
        />
    );
}

export default function App() {
    const { status, isAuthenticated, currentUser, logout } = useAuth();
    const locationKey = useSyncExternalStore(subscribeToLocation, getLocationSnapshot, getLocationSnapshot);

    const location = useMemo(() => {
        const [pathname, rawSearch = ""] = locationKey.split("?");

        return {
            pathname,
            search: rawSearch ? `?${rawSearch}` : "",
        };
    }, [locationKey]);

    const navigate = useCallback((nextPath, options = {}) => {
        const method = options.replace ? "replaceState" : "pushState";

        if (`${window.location.pathname}${window.location.search}` === nextPath) {
            return;
        }

        window.history[method]({}, "", nextPath);
        window.dispatchEvent(new PopStateEvent("popstate"));
    }, []);

    useEffect(() => {
        if (status === "loading") {
            return;
        }

        if (!isAuthenticated && isProtectedPath(location.pathname)) {
            const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
            navigate(`${LOGIN_PATH}?redirect=${redirect}`, { replace: true });
            return;
        }

        if (
            isAuthenticated
            && (location.pathname === "/" || location.pathname === LOGIN_PATH || location.pathname === REGISTER_PATH)
        ) {
            const params = new URLSearchParams(location.search);
            const redirect = normalizeRedirect(params.get("redirect"));
            navigate(redirect, { replace: true });
        }
    }, [status, isAuthenticated, location.pathname, location.search, navigate]);

    if (status === "loading") {
        return <SessionSkeleton />;
    }

    if (!isAuthenticated) {
        const params = new URLSearchParams(location.search);
        const redirectTo = normalizeRedirect(params.get("redirect"));
        const loginNotice = buildLoginNotice(location.search);

        if (location.pathname === REGISTER_PATH) {
            return <Register onNavigate={navigate} />;
        }

        return (
            <Login
                onSuccessRedirect={redirectTo}
                onNavigate={navigate}
                notice={loginNotice}
                initialEmail={params.get("email") ?? ""}
            />
        );
    }

    return (
        <AppShell user={currentUser} pathname={location.pathname} onNavigate={navigate} onLogout={logout}>
            <SignedInPage location={location} user={currentUser} onNavigate={navigate} />
        </AppShell>
    );
}
