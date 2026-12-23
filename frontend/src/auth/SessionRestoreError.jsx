import Button from "../components/ui/Button";

function describeError(error) {
    if (error?.status === 429) {
        return "Too many requests came from your network. Wait a minute, then try again.";
    }

    if (error?.status) {
        return "The server had a problem while checking your session. Try again in a moment.";
    }

    return "The server could not be reached. Check your connection, then try again.";
}

/** Shown instead of the app when the stored session could not be checked, but was not rejected either. */
export default function SessionRestoreError({ error, onRetry, onSignOut }) {
    return (
        <main className="flex min-h-screen items-center justify-center px-4 py-8">
            <div className="flex w-full max-w-md flex-col gap-6">
                <div role="alert" className="flex flex-col gap-2">
                    <h1 className="text-2xl font-semibold">Your session is not loaded yet</h1>
                    <p className="text-base">{describeError(error)}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Button variant="primary" onClick={onRetry} autoFocus>
                        Try again
                    </Button>
                    <Button onClick={onSignOut}>Sign out</Button>
                </div>
            </div>
        </main>
    );
}
