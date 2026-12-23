import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import AuthShell from "../components/auth/AuthShell";
import AppLink from "../components/ui/AppLink";
import Button from "../components/ui/Button";
import { TextField } from "../components/ui/Field";
import Notice from "../components/ui/Notice";
import { describeError } from "../lib/errors";
import { useFocusFirstError } from "../lib/useFocusFirstError";

const LOGIN_ERRORS = {
    401: "The email or password is wrong, or the account has been deactivated. Check both and try again.",
    429: "Too many sign-in attempts. Wait a minute, then try again.",
};

function validate({ email, password }) {
    const errors = {};
    if (!email.trim()) errors.email = "Enter the email address you registered with.";
    if (!password) errors.password = "Enter your password.";
    return errors;
}

export default function Login({ onSuccessRedirect = "/dashboard", onNavigate, notice = "", initialEmail = "" }) {
    const { login } = useAuth();

    const [email, setEmail] = useState(initialEmail);
    const [password, setPassword] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const [formRef, focusFirstError] = useFocusFirstError(fieldErrors);

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (isSubmitting) return;

        setError("");
        const errors = validate({ email, password });
        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) {
            focusFirstError();
            return;
        }

        setIsSubmitting(true);

        try {
            await login({ email: email.trim(), password });
            onNavigate?.(onSuccessRedirect, { replace: true });
        } catch (err) {
            setError(describeError(err, LOGIN_ERRORS));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthShell
            title="Sign in"
            footer={(
                <p>
                    No account yet?{" "}
                    <AppLink
                        to="/register"
                        onNavigate={(path) => onNavigate?.(path, { replace: true })}
                        className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                    >
                        Create an account
                    </AppLink>
                </p>
            )}
        >
            {notice && !error ? <Notice tone="success" className="mb-5">{notice}</Notice> : null}
            {error ? <Notice className="mb-5">{error}</Notice> : null}

            <form ref={formRef} noValidate className="space-y-5" onSubmit={handleSubmit}>
                <TextField
                    label="Email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    error={fieldErrors.email}
                    onChange={(event) => {
                        setEmail(event.target.value);
                        setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                />

                <TextField
                    label="Password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    error={fieldErrors.password}
                    onChange={(event) => {
                        setPassword(event.target.value);
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    trailing={(
                        <Button
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="w-20"
                            onClick={() => setShowPassword((prev) => !prev)}
                        >
                            {showPassword ? "Hide" : "Show"}
                        </Button>
                    )}
                />

                <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
                    {isSubmitting ? "Signing in" : "Sign in"}
                </Button>
            </form>
        </AuthShell>
    );
}
