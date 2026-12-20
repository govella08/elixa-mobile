import { Text } from "react-native";
import { router } from "expo-router";
import { Button, Card, Screen, st } from "@/components/ui";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";

/** Temporary home while the Teacher screens are rebuilt: shows who is signed in. */
export default function Home() {
    const t = useT();
    const { user, signOut } = useAuthStore();
    return (
        <Screen back={false} title={t("Hi {name}!", { name: user?.name ?? "" })}>
            <Card>
                <Text style={st.small}>{user?.role} · {user?.educationLevel?.name ?? user?.schoolAdmin?.schoolName ?? ""}</Text>
            </Card>
            <Button variant="quiet" label={t("Sign out")} onPress={() => void signOut().then(() => router.replace("/"))} />
        </Screen>
    );
}
