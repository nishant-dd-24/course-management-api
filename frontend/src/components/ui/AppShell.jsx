import { useEffect, useRef } from "react";
import Navigation from "./Navigation";
import { PAGE_TITLE_ID } from "./PageHeader";

/** Header, navigation and main landmark around every signed-in page. */
export default function AppShell({ user, pathname, onNavigate, onLogout, children }) {
    const previousPathname = useRef(pathname);

    useEffect(() => {
        if (previousPathname.current === pathname) {
            return;
        }

        // Route changes do not reload the page, so move focus to the new title for keyboard and screen reader users.
        previousPathname.current = pathname;
        document.getElementById(PAGE_TITLE_ID)?.focus();
    }, [pathname]);

    return (
        <>
            <a
                href="#main"
                className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-accent focus:px-4 focus:py-2 focus:font-semibold focus:text-on-accent"
            >
                Skip to content
            </a>
            <Navigation user={user} pathname={pathname} onNavigate={onNavigate} onLogout={onLogout} />
            <main id="main" className="mx-auto w-full max-w-page px-4 pt-8 pb-16 md:px-8">
                {children}
            </main>
        </>
    );
}
