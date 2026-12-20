import { Text } from "react-native";
import { router } from "expo-router";
import { Button, Card, Screen, st } from "@/components/ui";
import { useAuthStore } from "@/lib/auth";
import { useT } from "@/lib/i18n";

/** Teachers waiting for their school (or Elixa) to accept them. */
export default function TeacherWaiting() {
    const t = useT();
    const { user, loadUser, signOut } = useAuthStore();
    const school = user?.teacher?.waitingFor;
    const rejected = user?.teacher?.status === "REJECTED";
    return (
        <Screen back={false} title={rejected ? t("Not approved") : t("Waiting for your school")} onRefresh={() => void loadUser().then(() => router.replace("/"))}>
            <Card>
                <Text style={st.small}>
                    {rejected
                        ? t("Unfortunately your teacher application was not approved. Contact support if you think this is a mistake.")
                        : school
                            ? t("{school} needs to accept you before your teacher pages open. You'll get a notification as soon as they do.", { school })
                            : t("Your teacher account is waiting for approval. You'll get a notification as soon as it's reviewed.")}
                </Text>
            </Card>
            <Button variant="quiet" label={t("Check again")} onPress={() => void loadUser().then(() => router.replace("/"))} />
            <Button variant="quiet" label={t("Sign out")} onPress={() => void signOut().then(() => router.replace("/"))} />
        </Screen>
    );
}
