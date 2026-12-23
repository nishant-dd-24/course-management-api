import { useDocumentTitle } from "../../lib/useDocumentTitle";

const ROLES = [
    { name: "Students", does: "browse active courses and enroll while seats are free." },
    { name: "Instructors", does: "create courses, set seat limits and see who enrolled." },
    { name: "Admins", does: "assign roles and deactivate accounts." },
];

export default function AuthShell({ title, description, children, footer }) {
    useDocumentTitle(title);

    return (
        <div className="grid min-h-dvh max-lg:grid-rows-[auto_1fr] lg:grid-cols-2">
            <header className="flex flex-col justify-between gap-12 bg-panel px-4 py-5 text-on-panel sm:px-8 lg:px-16 lg:py-14">
                <p className="font-heading text-xl font-semibold text-balance lg:text-display">Course Management</p>
                <dl className="hidden max-w-prose border-t border-panel-line lg:block">
                    {ROLES.map(({ name, does }) => (
                        <div key={name} className="grid grid-cols-4 gap-4 border-b border-panel-line py-4">
                            <dt className="font-heading font-semibold">{name}</dt>
                            <dd className="col-span-3 text-on-panel-muted">{does}</dd>
                        </div>
                    ))}
                </dl>
            </header>

            <main className="px-4 pt-10 pb-16 sm:px-8 lg:flex lg:items-center lg:px-16 lg:py-14">
                <div className="mx-auto w-full max-w-form lg:mx-0">
                    <img src="/logo-mark.png" alt="" width="56" height="56" className="size-14 max-lg:hidden" />
                    <h1 className="text-2xl lg:mt-6">{title}</h1>
                    {description ? <p className="mt-2 text-ink-muted">{description}</p> : null}
                    <div className="mt-6">{children}</div>
                    <div className="mt-6 text-ink-muted">{footer}</div>
                </div>
            </main>
        </div>
    );
}
