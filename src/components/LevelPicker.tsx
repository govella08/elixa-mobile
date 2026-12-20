import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Loading, Pill, st } from "@/components/ui";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { subjectEmoji } from "@/lib/subjectIcon";

type Levels = { levels: { id: string; name: string; slug: string }[]; grades: { id: string; name: string; educationLevelId: string }[] };
type Level = { level: { subjects: { id: string; name: string; icon: string | null }[] } };

export type LevelChoice = { levelId: string | null; levelSlug: string | null; gradeId: string | null; subjectId: string | null };
export const emptyChoice: LevelChoice = { levelId: null, levelSlug: null, gradeId: null, subjectId: null };

/** Level, then class (when the level has classes), then optionally subject — as rows of chips. */
export function LevelPicker({ value, onChange, withSubject = false }: { value: LevelChoice; onChange: (v: LevelChoice) => void; withSubject?: boolean }) {
    const t = useT();
    const { data, isLoading } = useQuery<Levels>({ queryKey: ["levels-list"], queryFn: async () => (await api.get("/api/mobile/levels")).data });
    const { data: level } = useQuery<Level>({
        queryKey: ["level", value.levelSlug],
        queryFn: async () => (await api.get(`/api/mobile/levels/${value.levelSlug}`)).data,
        enabled: withSubject && !!value.levelSlug,
    });
    if (isLoading || !data) return <Loading />;
    const grades = data.grades.filter((g) => g.educationLevelId === value.levelId);

    return (
        <View style={{ gap: 10 }}>
            <Text style={st.label}>{t("Level")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {data.levels.map((l) => <Pill key={l.id} label={l.name} active={value.levelId === l.id} onPress={() => onChange({ levelId: l.id, levelSlug: l.slug, gradeId: null, subjectId: null })} />)}
            </ScrollView>
            {grades.length > 0 && (
                <>
                    <Text style={st.label}>{t("Class")}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                        {grades.map((g) => <Pill key={g.id} label={g.name} active={value.gradeId === g.id} onPress={() => onChange({ ...value, gradeId: g.id })} />)}
                    </ScrollView>
                </>
            )}
            {withSubject && value.levelSlug && (
                <>
                    <Text style={st.label}>{t("Subject")}</Text>
                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                        {level?.level.subjects.map((s) => <Pill key={s.id} label={`${subjectEmoji(s.name, s.icon)} ${s.name}`} active={value.subjectId === s.id} onPress={() => onChange({ ...value, subjectId: s.id })} />)}
                    </View>
                </>
            )}
        </View>
    );
}

/** True when the level is picked and, if it has classes, a class too. */
export function useLevelReady(value: LevelChoice) {
    const { data } = useQuery<Levels>({ queryKey: ["levels-list"], queryFn: async () => (await api.get("/api/mobile/levels")).data });
    const hasGrades = !!data?.grades.some((g) => g.educationLevelId === value.levelId);
    return !!value.levelId && (!hasGrades || !!value.gradeId);
}
