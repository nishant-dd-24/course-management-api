import { cn } from "../../lib/cn";
import AppLink from "./AppLink";
import Button from "./Button";

const DASHBOARD = { label: "Dashboard", path: "/dashboard" };
const COURSES = { label: "Courses", path: "/courses" };

function getNavItems(role) {
    return role === "ADMIN"
        ? [DASHBOARD, COURSES, { label: "Users", path: "/users" }]
        : [DASHBOARD, COURSES, { label: "Enrollments", path: "/enrollments" }];
}

export default function Navigation({ user, pathname, onNavigate, onLogout }) {
    return (
        <header className="border-b border-line bg-surface">
            <div className="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-x-6 px-4 pt-3 md:px-8 md:py-3">
                <AppLink
                    to="/dashboard"
                    onNavigate={onNavigate}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-control md:flex-none"
                >
                    <img src="/logo-mark.png" alt="" width="36" height="36" className="size-9 shrink-0" />
                    <span className="min-w-0">
                        <span className="block font-heading text-base font-semibold">Course Management</span>
                        <span className="flex text-sm text-ink-muted md:max-w-56 lg:max-w-80">
                            <bdi title={user?.name} className="truncate">{user?.name ?? "Unnamed user"}</bdi>
                            <span className="shrink-0 whitespace-pre">, {user?.role?.toLowerCase() ?? "no role"}</span>
                        </span>
                    </span>
                </AppLink>

                <nav aria-label="Main" className="order-last -mx-3 basis-full md:order-none md:mx-0 md:ml-auto md:basis-auto">
                    <ul className="flex">
                        {getNavItems(user?.role).map(({ label, path }) => {
                            const isCurrent = pathname === path;

                            return (
                                <li key={path}>
                                    <AppLink
                                        to={path}
                                        onNavigate={onNavigate}
                                        aria-current={isCurrent ? "page" : undefined}
                                        className={cn(
                                            "flex min-h-11 items-center rounded-control px-3 transition-colors duration-150 ease-out hover:bg-raised active:bg-line",
                                            isCurrent
                                                ? "font-semibold text-ink underline decoration-accent decoration-2 underline-offset-8"
                                                : "text-ink-muted hover:text-ink"
                                        )}
                                    >
                                        {label}
                                    </AppLink>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <Button size="sm" onClick={onLogout}>Log out</Button>
            </div>
        </header>
    );
}
