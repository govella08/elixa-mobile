import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import { api, setUnauthorizedHandler, TOKEN_KEY } from "@/lib/api";

export type Role = "STUDENT" | "PARENT" | "TEACHER" | "SCHOOL_ADMIN" | "ADMIN";

export type User = {
    id: string;
    name: string | null;
    email: string | null;
    phone?: string | null;
    image?: string | null;
    role: Role;
    xp: number;
    streak: number;
    educationLevel: { id: string; name: string; slug: string; isHigherEd?: boolean } | null;
    gradeLevel: { id: string; name: string } | null;
    /** Teachers: approved, or still waiting for their school / Elixa. */
    teacher: { status: string; waitingFor: string | null } | null;
    /** School invitations waiting for an answer. */
    invitations: number;
    /** School admins (and teachers who also run their school): role and what it allows. */
    schoolAdmin: { role: "HEAD" | "ACADEMIC" | "ICT"; can: Record<string, boolean>; schoolName: string; locked: boolean } | null;
    plan: { tier: "FREE" | "PRO" | "MAX"; source: string; endsAt: string | null; inGrace: boolean } | null;
};

type AuthState = {
    user: User | null;
    /** True until the stored token has been checked at start-up. */
    loading: boolean;
    /** Reads the stored token and loads the user (start-up and after changes). */
    loadUser: () => Promise<void>;
    /** Keeps a token from any sign-in and loads that user. */
    signInWithToken: (token: string) => Promise<User | null>;
    signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    loading: true,

    loadUser: async () => {
        const token = await SecureStore.getItemAsync(TOKEN_KEY);
        if (!token) {
            set({ user: null, loading: false });
            return;
        }
        try {
            const res = await api.get("/api/mobile/auth/me");
            set({ user: res.data.user as User, loading: false });
        } catch (e) {
            // A rejected token means signed out; a network problem keeps whoever was signed in.
            const status = (e as { response?: { status?: number } })?.response?.status;
            if (status === 401 || status === 404) {
                await SecureStore.deleteItemAsync(TOKEN_KEY);
                set({ user: null, loading: false });
            } else set({ loading: false });
        }
    },

    signInWithToken: async (token) => {
        await SecureStore.setItemAsync(TOKEN_KEY, token);
        await get().loadUser();
        return get().user;
    },

    signOut: async () => {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        set({ user: null });
    },
}));

setUnauthorizedHandler(() => {
    if (useAuthStore.getState().user) void useAuthStore.getState().signOut();
});

/** Where each kind of user starts. */
export function homeFor(user: User): string {
    switch (user.role) {
        case "STUDENT":
            return "/(tabs)/dashboard";
        case "PARENT":
            return "/(parent)/dashboard";
        case "TEACHER":
            return user.teacher?.status === "APPROVED" ? "/(teacher)/dashboard" : "/teacher-waiting";
        case "SCHOOL_ADMIN":
            return "/(school)/overview";
        case "ADMIN":
            return "/(admin)/dashboard";
    }
}
