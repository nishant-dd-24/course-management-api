/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { configureApiClient } from "../api/client";
import * as authService from "../services/authService";
import SessionRestoreError from "./SessionRestoreError";
import {
    clearStoredSession,
    readRefreshToken,
    readStoredUser,
    writeRefreshToken,
    writeStoredUser,
} from "./tokenStore";

const AuthContext = createContext(null);

/** Only these mean the refresh token is no longer good. A 429, a 5xx or a network error says nothing about it. */
function isSessionRejected(error) {
    return error?.status === 401 || error?.status === 403;
}

export function AuthProvider({ children }) {
    const initialRefreshToken = readRefreshToken();

    const [authState, setAuthState] = useState(() => ({
        status: initialRefreshToken ? "loading" : "anonymous",
        accessToken: null,
        refreshToken: initialRefreshToken,
        user: readStoredUser(),
        restoreError: null,
    }));

    const sessionVersionRef = useRef(0);
    // Read by the API client. A ref, because child effects run before this component's
    // effects and would otherwise send their first requests without the new token.
    const accessTokenRef = useRef(null);

    const clearSession = useCallback(() => {
        sessionVersionRef.current += 1;
        accessTokenRef.current = null;
        clearStoredSession();
        setAuthState({
            status: "anonymous",
            accessToken: null,
            refreshToken: null,
            user: null,
            restoreError: null,
        });
    }, []);

    const applyLoginSession = useCallback(({ accessToken, refreshToken, user }) => {
        sessionVersionRef.current += 1;
        accessTokenRef.current = accessToken;
        writeRefreshToken(refreshToken);
        writeStoredUser(user);

        setAuthState({
            status: "authenticated",
            accessToken,
            refreshToken,
            user,
            restoreError: null,
        });
    }, []);

    const refreshSession = useCallback(async () => {
        const versionAtStart = sessionVersionRef.current;
        const storedRefreshToken = readRefreshToken();
        let refreshed;

        try {
            refreshed = await authService.refresh(storedRefreshToken);
        } catch (error) {
            if (sessionVersionRef.current === versionAtStart && isSessionRejected(error)) {
                clearSession();
            }

            throw error;
        }

        if (sessionVersionRef.current !== versionAtStart) {
            throw new Error("Session changed during refresh");
        }

        accessTokenRef.current = refreshed.accessToken;
        setAuthState((prev) => ({
            ...prev,
            status: "authenticated",
            accessToken: refreshed.accessToken,
            refreshToken: storedRefreshToken,
            restoreError: null,
        }));

        return refreshed.accessToken;
    }, [clearSession]);

    const restoreSession = useCallback(async () => {
        const versionAtStart = sessionVersionRef.current;

        try {
            await refreshSession();
        } catch (error) {
            if (sessionVersionRef.current !== versionAtStart) {
                return;
            }

            // The session was neither rejected nor replaced: keep it and offer a retry.
            setAuthState((prev) => (
                prev.status === "loading" ? { ...prev, status: "restore-failed", restoreError: error } : prev
            ));
        }
    }, [refreshSession]);

    /** Drops what this tab holds in memory and signs in again from the stored session. */
    const reloadStoredSession = useCallback(() => {
        sessionVersionRef.current += 1;
        accessTokenRef.current = null;
        setAuthState({
            status: "loading",
            accessToken: null,
            refreshToken: readRefreshToken(),
            user: readStoredUser(),
            restoreError: null,
        });
        restoreSession();
    }, [restoreSession]);

    const login = useCallback(async ({ email, password }) => {
        const session = await authService.login({ email, password });
        applyLoginSession(session);
    }, [applyLoginSession]);

    const logout = useCallback(async () => {
        const snapshot = {
            refreshToken: readRefreshToken(),
            accessToken: accessTokenRef.current,
        };

        clearSession();

        try {
            await authService.logout(snapshot);
        } catch {
            // Local session is already cleared; remote logout failure is non-blocking.
        }
    }, [clearSession]);

    useEffect(() => {
        configureApiClient({
            getAccessToken: () => accessTokenRef.current,
            refreshSession,
        });
    }, [refreshSession]);

    useEffect(() => {
        if (readRefreshToken()) {
            restoreSession();
        }
    }, [restoreSession]);

    useEffect(() => {
        function handleStorage(event) {
            if (event.key !== "refreshToken" && event.key !== "authUser") {
                return;
            }

            const nextRefreshToken = readRefreshToken();
            const nextUser = readStoredUser();

            if (!nextRefreshToken) {
                clearSession();
                return;
            }

            // Another tab signed in, maybe with another account, so this tab's access token
            // may belong to someone else. A signed-out tab stays on its sign-in page.
            if (event.key === "refreshToken" && authState.status !== "anonymous") {
                reloadStoredSession();
                return;
            }

            setAuthState((prev) => ({
                ...prev,
                refreshToken: nextRefreshToken,
                user: nextUser,
            }));
        }

        window.addEventListener("storage", handleStorage);
        return () => window.removeEventListener("storage", handleStorage);
    }, [authState.status, clearSession, reloadStoredSession]);

    const value = useMemo(
        () => ({
            status: authState.status,
            isAuthenticated: authState.status === "authenticated",
            accessToken: authState.accessToken,
            refreshToken: authState.refreshToken,
            currentUser: authState.user,
            login,
            logout,
            clearSession,
        }),
        [authState, login, logout, clearSession]
    );

    return (
        <AuthContext.Provider value={value}>
            {authState.status === "restore-failed" ? (
                <SessionRestoreError error={authState.restoreError} onRetry={reloadStoredSession} onSignOut={logout} />
            ) : children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }

    return context;
}
