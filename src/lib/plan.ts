import { useAuthStore } from "@/lib/auth";
import { useT, useLocaleStore } from "@/lib/i18n";

export const PLAN_NAME = { FREE: "Free", PRO: "Pro", MAX: "Max" } as const;

/** "Free plan · Switch to Pro or Max", or "Pro until 15 Jan". */
export function usePlanLabel(): string | null {
    const t = useT();
    const locale = useLocaleStore((s) => s.locale);
    const plan = useAuthStore((s) => s.user?.plan);
    if (!plan) return null;
    if (plan.tier === "FREE") return t("Free plan · Switch to Pro or Max");
    if (!plan.endsAt) return PLAN_NAME[plan.tier];
    const date = new Date(plan.endsAt).toLocaleDateString(locale === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short" });
    return t("{plan} until {date}", { plan: PLAN_NAME[plan.tier], date });
}
