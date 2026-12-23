import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import Notice from "../components/ui/Notice";
import PageHeader from "../components/ui/PageHeader";
import Pagination from "../components/ui/Pagination";
import Select from "../components/ui/Select";
import { SkeletonRows } from "../components/ui/Skeleton";
import Table from "../components/ui/Table";
import { useToast } from "../components/ui/ToastContext";
import { describeError } from "../lib/errors";
import { formatCount } from "../lib/format";

const PAGE_SIZE = 10;

const ROLE_LABELS = { STUDENT: "Student", INSTRUCTOR: "Instructor", ADMIN: "Admin" };

const COLUMNS = [
    { label: "User" },
    { label: "Role", className: "w-44" },
    { label: "Status", className: "w-32" },
    { label: "Action", className: "w-32 text-right" },
];

function buildQuery(page) {
    // Without a sort order the database may reorder rows after an update, so pages could repeat or skip users.
    return `?page=${page}&size=${PAGE_SIZE}&sortBy=ID`;
}

export default function Users() {
    const { currentUser } = useAuth();
    const toast = useToast();

    const [page, setPage] = useState(0);
    const [usersPage, setUsersPage] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [actionLoadingId, setActionLoadingId] = useState(null);
    const [confirmation, setConfirmation] = useState(null);

    const loadUsers = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");
        try {
            setUsersPage(await apiFetch(`/users${buildQuery(page)}`));
        } catch (error) {
            setLoadError(describeError(error));
        } finally {
            setIsLoading(false);
        }
    }, [page]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Data fetching on mount is a standard pattern in plain React.
        loadUsers();
    }, [loadUsers]);

    function updateUser(id, changes) {
        setUsersPage((prev) => {
            if (!prev) return prev;
            return {
                ...prev,
                content: (prev.content ?? []).map((item) => (item.id === id ? { ...item, ...changes } : item)),
            };
        });
    }

    async function deactivate(user) {
        setActionLoadingId(user.id);

        try {
            await apiFetch(`/users/${user.id}`, { method: "DELETE" });
            updateUser(user.id, { isActive: false });
            toast.success("Account deactivated", `${user.name} can no longer sign in.`);
        } catch (error) {
            toast.error(`${user.name}'s account is still active`, describeError(error));
        } finally {
            setActionLoadingId(null);
            setConfirmation(null);
        }
    }

    async function changeRole(user, newRole, { canUndo = true } = {}) {
        setActionLoadingId(user.id);

        try {
            await apiFetch(`/users/${user.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role: newRole }),
            });

            updateUser(user.id, { role: newRole });
            toast.success(
                "Role changed",
                `${user.name} is now ${ROLE_LABELS[newRole].toLowerCase()}.`,
                canUndo ? {
                    label: `Change back to ${ROLE_LABELS[user.role].toLowerCase()}`,
                    onAction: () => changeRole({ ...user, role: newRole }, user.role, { canUndo: false }),
                } : undefined
            );
        } catch (error) {
            toast.error(`${user.name}'s role did not change`, describeError(error));
        } finally {
            setActionLoadingId(null);
            setConfirmation(null);
        }
    }

    function handleRoleSelect(user, newRole) {
        if (user.role === newRole) return;

        if (user.id !== currentUser?.id) {
            changeRole(user, newRole);
            return;
        }

        // An admin who gives up their own role cannot take it back, so this one asks first.
        setConfirmation({
            title: "Remove your own admin role?",
            description: `Your role changes to ${ROLE_LABELS[newRole].toLowerCase()} and you lose access to this page. Only another admin can undo this.`,
            confirmLabel: "Remove admin role",
            run: () => changeRole(user, newRole, { canUndo: false }),
        });
    }

    function handleDeactivateClick(user) {
        const isSelf = user.id === currentUser?.id;

        setConfirmation({
            title: isSelf ? "Deactivate your own account?" : "Deactivate this account?",
            description: `${isSelf ? "You" : user.name} will not be able to sign in. Registering with ${user.email} again restores the account.`,
            confirmLabel: "Deactivate account",
            run: () => deactivate(user),
        });
    }

    const users = usersPage?.content ?? [];

    return (
        <>
            <PageHeader title="Users" summary={usersPage ? formatCount(usersPage.totalElements, "account") : null} />

            <ConfirmDialog
                request={confirmation}
                isBusy={actionLoadingId !== null}
                onConfirm={() => confirmation.run()}
                onCancel={() => setConfirmation(null)}
            />

            {loadError ? (
                <Notice
                    title="Users did not load"
                    action={<Button size="sm" onClick={loadUsers}>Load users again</Button>}
                >
                    {loadError}
                </Notice>
            ) : isLoading ? (
                <SkeletonRows rows={PAGE_SIZE} hasText={false} label="Loading users" />
            ) : users.length === 0 ? (
                <EmptyState title="No users on this page" description="Accounts are listed here once people register." />
            ) : (
                <Table caption="User accounts" columns={COLUMNS} isStacked>
                    {users.map((user) => (
                        <UserRow
                            key={user.id}
                            user={user}
                            isSelf={user.id === currentUser?.id}
                            isBusy={actionLoadingId === user.id}
                            onRoleSelect={handleRoleSelect}
                            onDeactivate={handleDeactivateClick}
                        />
                    ))}
                </Table>
            )}

            {loadError ? null : (
                <Pagination pageData={usersPage} isLoading={isLoading} onChange={setPage} label="User pages" />
            )}
        </>
    );
}

function UserRow({ user, isSelf, isBusy, onRoleSelect, onDeactivate }) {
    return (
        <tr role="row" className="border-b border-line max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-3 max-md:py-4">
            <td role="cell" className="max-md:basis-full md:py-3 md:pr-6">
                <span className="font-semibold wrap-anywhere"><bdi>{user.name}</bdi></span>
                {isSelf ? <span className="text-ink-muted"> (you)</span> : null}
                <span className="block text-sm text-ink-muted wrap-anywhere">{user.email}</span>
            </td>
            <td role="cell" className="md:py-3 md:pr-6">
                <Select
                    aria-label={`Role of ${user.name}`}
                    value={user.role}
                    disabled={isBusy}
                    onChange={(event) => onRoleSelect(user, event.target.value)}
                    wrapperClassName="w-36"
                    className="min-h-9 text-sm disabled:cursor-progress pointer-coarse:min-h-11"
                >
                    {Object.entries(ROLE_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                    ))}
                </Select>
            </td>
            <td role="cell" className="text-sm md:py-3 md:pr-6">
                {user.isActive ? <span className="text-ink-muted">Active</span> : <Badge variant="warning">Deactivated</Badge>}
            </td>
            <td role="cell" className="max-md:ml-auto md:py-3 md:text-right">
                {user.isActive ? (
                    <Button variant="quiet" size="sm" disabled={isBusy} onClick={() => onDeactivate(user)} className="-mr-3">
                        Deactivate<span className="sr-only"> {user.name}</span>
                    </Button>
                ) : null}
            </td>
        </tr>
    );
}
