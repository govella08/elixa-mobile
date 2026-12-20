import axios from "axios";
import * as SecureStore from "expo-secure-store";

/** The Elixa server the app talks to (EXPO_PUBLIC_API_URL in .env). */
export const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "https://zapp-uzk5.vercel.app").replace(/\/$/, "");
export const TOKEN_KEY = "elixa.token";

export const api = axios.create({ baseURL: BASE_URL, timeout: 30_000 });

// Every request carries the signed-in user's token.
api.interceptors.request.use(async (config) => {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

/** Called when the server says the token is no longer valid (set by the auth store). */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) {
    onUnauthorized = fn;
}

api.interceptors.response.use(
    (r) => r,
    (error) => {
        if (error?.response?.status === 401 && error.config?.headers?.Authorization) onUnauthorized?.();
        return Promise.reject(error);
    },
);

/** The server's error message, or a fallback. */
export function errorMessage(e: unknown, fallback = "Something went wrong. Please try again."): string {
    const data = (e as { response?: { data?: { error?: unknown; message?: unknown } } })?.response?.data;
    const msg = data?.error ?? data?.message;
    return typeof msg === "string" ? msg : fallback;
}

/** The server's error code (e.g. "wrongPin", "badPhone"), if it sent one. */
export function errorCode(e: unknown): string | null {
    const data = (e as { response?: { data?: { error?: unknown } } })?.response?.data;
    return typeof data?.error === "string" ? data.error : null;
}
