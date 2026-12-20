import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import { api, TOKEN_KEY } from "@/lib/api";
import { useAuthStore } from "@/lib/auth";

/**
 * Child mode: a parent hands the phone to a child. The parent's token is kept aside and the child's is used.
 * Going back needs a 4-digit code the child doesn't know: the last 4 digits of the parent's phone,
 * or a PIN the parent picks (parents who signed up with email). It is kept in the phone's encrypted secure storage.
 */
const KEY = "elixa.childMode";

type Saved = { parentToken: string; childName: string; code: string; usesPhone: boolean };

export const phoneLast4 = (phone: string | null | undefined) => (phone ? phone.replace(/\D/g, "").slice(-4) : null);

type State = {
    active: Saved | null;
    load: () => Promise<void>;
    /** Switches to the child. `code` is the parent's PIN when they have no phone number. */
    enter: (childId: string, childName: string, code?: string) => Promise<void>;
    /** Back to the parent when the code matches; false otherwise. */
    exit: (code: string) => Promise<boolean>;
};

export const useChildMode = create<State>((set, get) => ({
    active: null,

    load: async () => {
        const raw = await SecureStore.getItemAsync(KEY);
        set({ active: raw ? (JSON.parse(raw) as Saved) : null });
    },

    enter: async (childId, childName, code) => {
        const parent = useAuthStore.getState().user;
        const parentToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const last4 = phoneLast4(parent?.phone);
        const secret = last4 ?? code;
        if (!parentToken || !secret || secret.length !== 4) throw new Error("A 4-digit code is needed.");
        const res = await api.post(`/api/mobile/parent/children/${childId}/switch`);
        const saved: Saved = { parentToken, childName, code: secret, usesPhone: !!last4 };
        await SecureStore.setItemAsync(KEY, JSON.stringify(saved));
        set({ active: saved });
        await useAuthStore.getState().signInWithToken(res.data.token);
    },

    exit: async (code) => {
        const saved = get().active;
        if (!saved) return true;
        if (code !== saved.code) return false;
        await SecureStore.deleteItemAsync(KEY);
        set({ active: null });
        await useAuthStore.getState().signInWithToken(saved.parentToken);
        return true;
    },
}));
