import { useEffect, useState } from "react";
import Button from "../ui/Button";
import { TextAreaField, TextField } from "../ui/Field";
import Notice from "../ui/Notice";
import { formatCount, formatNumber } from "../../lib/format";
import { useFocusFirstError } from "../../lib/useFocusFirstError";

// Limits enforced by the API.
const MAX_TITLE_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 2000;
const DEFAULT_SEATS = 20;

function normalizeInitialValues(initialValues) {
    return {
        title: initialValues?.title ?? "",
        description: initialValues?.description ?? "",
        maxSeats: initialValues?.maxSeats ? String(initialValues.maxSeats) : "",
    };
}

function validate(values, seatsTaken) {
    const errors = {};
    const title = values.title.trim();
    const description = values.description.trim();

    if (!title) {
        errors.title = "Enter a title.";
    } else if (title.length > MAX_TITLE_LENGTH) {
        errors.title = `Shorten the title to ${MAX_TITLE_LENGTH} characters or fewer (now ${title.length}).`;
    }

    if (!description) {
        errors.description = "Enter a description.";
    } else if (description.length > MAX_DESCRIPTION_LENGTH) {
        errors.description = `Shorten the description to ${formatNumber(MAX_DESCRIPTION_LENGTH)} characters or fewer.`;
    }

    if (values.maxSeats) {
        const seats = Number(values.maxSeats);

        if (!Number.isInteger(seats) || seats < 1) {
            errors.maxSeats = "Enter a whole number of 1 or more.";
        } else if (seats < seatsTaken) {
            errors.maxSeats = `${formatCount(seatsTaken, "seat is", "seats are")} already taken. Enter ${formatNumber(seatsTaken)} or more.`;
        }
    }

    return errors;
}

export default function CourseForm({
    mode,
    initialValues,
    isSubmitting,
    submitError,
    onSubmit,
    onCancel,
    onDirtyChange,
    isConfirmingDiscard,
    onKeepEditing,
    onDiscard,
}) {
    const [initial] = useState(() => normalizeInitialValues(initialValues));
    const [values, setValues] = useState(initial);
    const [fieldErrors, setFieldErrors] = useState({});
    const [formRef, focusFirstError] = useFocusFirstError(fieldErrors);

    const isEdit = mode === "edit";
    const seatsTaken = isEdit ? initialValues.maxSeats - initialValues.availableSeats : 0;
    const isDirty = Object.keys(initial).some((field) => values[field] !== initial[field]);

    useEffect(() => {
        onDirtyChange(isDirty);
    }, [isDirty, onDirtyChange]);

    function fieldProps(field) {
        return {
            value: values[field],
            error: fieldErrors[field],
            onChange: (event) => {
                setValues((prev) => ({ ...prev, [field]: event.target.value }));
                setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
            },
            onBlur: () => {
                // Leave fields alone that have not been filled in yet; submitting checks them.
                if (values[field]) {
                    setFieldErrors((prev) => ({ ...prev, [field]: validate(values, seatsTaken)[field] }));
                }
            },
        };
    }

    function handleSubmit(event) {
        event.preventDefault();
        if (isSubmitting) return;

        const errors = validate(values, seatsTaken);
        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) {
            focusFirstError();
            return;
        }

        onSubmit({
            title: values.title.trim(),
            description: values.description.trim(),
            maxSeats: values.maxSeats ? Number(values.maxSeats) : null,
        });
    }

    return (
        <form ref={formRef} noValidate className="space-y-5" onSubmit={handleSubmit}>
            {submitError ? <Notice title={isEdit ? "Changes not saved" : "Course not created"}>{submitError}</Notice> : null}

            <TextField label="Title" data-autofocus {...fieldProps("title")} />

            <TextAreaField
                label="Description"
                rows={6}
                hint={`${formatNumber(values.description.trim().length)} of ${formatNumber(MAX_DESCRIPTION_LENGTH)} characters`}
                {...fieldProps("description")}
            />

            <TextField
                label="Seats"
                optional
                type="number"
                inputMode="numeric"
                min="1"
                hint={isEdit
                    ? `Leave blank to keep ${formatCount(initialValues.maxSeats, "seat")}.`
                    : `Leave blank for ${DEFAULT_SEATS} seats.`}
                {...fieldProps("maxSeats")}
            />

            {isConfirmingDiscard ? (
                <Notice
                    tone="warning"
                    title="Discard what you typed?"
                    action={(
                        <div className="flex flex-wrap gap-2">
                            <Button size="sm" onClick={onKeepEditing}>Keep editing</Button>
                            <Button size="sm" variant="danger" onClick={onDiscard}>Discard changes</Button>
                        </div>
                    )}
                />
            ) : (
                <div className="flex flex-wrap justify-end gap-2">
                    <Button onClick={onCancel}>Cancel</Button>
                    <Button type="submit" variant="primary" isLoading={isSubmitting}>
                        {isEdit ? "Save changes" : "Create course"}
                    </Button>
                </div>
            )}
        </form>
    );
}
