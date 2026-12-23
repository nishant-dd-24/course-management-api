import { useState } from "react";
import { ApiError } from "../api/client";
import { register as registerUser } from "../services/authService";
import AuthShell from "../components/auth/AuthShell";
import AppLink from "../components/ui/AppLink";
import Button from "../components/ui/Button";
import { TextField } from "../components/ui/Field";
import Notice from "../components/ui/Notice";
import { describeError } from "../lib/errors";
import { useFocusFirstError } from "../lib/useFocusFirstError";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values) {
    const errors = {};

    if (!values.name.trim()) {
        errors.name = "Enter your name.";
    } else if (values.name.trim().length > 50) {
        errors.name = `Shorten the name to 50 characters or fewer (now ${values.name.trim().length}).`;
    }

    if (!values.email.trim()) {
        errors.email = "Enter your email address.";
    } else if (!EMAIL_REGEX.test(values.email.trim())) {
        errors.email = "Enter a full email address, such as priya@university.edu.";
    }

    if (!values.password) {
        errors.password = "Choose a password.";
    } else if (values.password.length < 8) {
        errors.password = "Use at least 8 characters.";
    } else if (!/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) {
        errors.password = "Use at least one letter and one number.";
    }

    if (!values.confirmPassword) {
        errors.confirmPassword = "Enter the same password again.";
    } else if (values.password !== values.confirmPassword) {
        errors.confirmPassword = "The two passwords are different. Enter the same one in both fields.";
    }

    return errors;
}

const REGISTER_ERRORS = {
    409: "An account with this email already exists. Sign in instead, or use another email.",
};

const EMPTY_VALUES = { name: "", email: "", password: "", confirmPassword: "" };

export default function Register({ onNavigate }) {
    const [values, setValues] = useState(EMPTY_VALUES);
    const [fieldErrors, setFieldErrors] = useState({});
    const [apiError, setApiError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formRef, focusFirstError] = useFocusFirstError(fieldErrors);

    function updateField(field, value) {
        setValues((prev) => ({ ...prev, [field]: value }));
        setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }

    /** Checks a field when the user leaves it, but does not complain about one they have not filled in yet. */
    function validateField(field) {
        if (values[field]) {
            setFieldErrors((prev) => ({ ...prev, [field]: validate(values)[field] }));
        }
    }

    function fieldProps(field) {
        return {
            value: values[field],
            error: fieldErrors[field],
            onChange: (event) => updateField(field, event.target.value),
            onBlur: () => validateField(field),
        };
    }

    async function handleSubmit(event) {
        event.preventDefault();
        if (isSubmitting) return;

        setApiError("");
        const errors = validate(values);
        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) {
            focusFirstError();
            return;
        }

        setIsSubmitting(true);

        try {
            await registerUser({
                name: values.name.trim(),
                email: values.email.trim(),
                password: values.password,
            });

            const loginPath = `/login?registered=1&email=${encodeURIComponent(values.email.trim())}`;
            onNavigate?.(loginPath, { replace: true });
        } catch (error) {
            const serverFieldErrors = error instanceof ApiError ? error.data?.errors : null;

            if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
                setFieldErrors(serverFieldErrors);
                focusFirstError();
            } else {
                setApiError(describeError(error, REGISTER_ERRORS));
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <AuthShell
            title="Create an account"
            description="New accounts start as student accounts. An admin can change your role later."
            footer={(
                <p>
                    Already registered?{" "}
                    <AppLink
                        to="/login"
                        onNavigate={(path) => onNavigate?.(path, { replace: true })}
                        className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                    >
                        Sign in
                    </AppLink>
                </p>
            )}
        >
            {apiError ? <Notice className="mb-5">{apiError}</Notice> : null}

            <form ref={formRef} noValidate className="space-y-5" onSubmit={handleSubmit}>
                <TextField label="Name" autoComplete="name" {...fieldProps("name")} />
                <TextField label="Email" type="email" autoComplete="email" {...fieldProps("email")} />
                <TextField
                    label="Password"
                    hint="At least 8 characters, with a letter and a number."
                    type="password"
                    autoComplete="new-password"
                    {...fieldProps("password")}
                />
                <TextField label="Repeat password" type="password" autoComplete="new-password" {...fieldProps("confirmPassword")} />

                <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
                    {isSubmitting ? "Creating account" : "Create account"}
                </Button>
            </form>
        </AuthShell>
    );
}
