// Envia notificações para os aparelhos do aluno, respeitando as opções de notificação dele.
// Nunca derruba a ação principal: se o envio falhar, só registra o erro e segue.
import { getMessaging } from "firebase-admin/messaging";
import { getSettings } from "./settings.service";
import { dropPushTokens, listPushTokens } from "./pushTokens.service";

export type PushKind = "achievements" | "friendActivity" | "dailyReminder";

const DEAD = [
    "messaging/registration-token-not-registered",
    "messaging/invalid-registration-token",
];

export async function notifyUser(
    userId: string,
    kind: PushKind,
    message: { title: string; body: string },
    platform?: "web",
) {
    try {
        const settings = await getSettings(userId);

        if (!settings.notifications[kind]) return;

        const tokens = await listPushTokens(userId, platform);

        if (tokens.length === 0) return;

        const result = await getMessaging().sendEachForMulticast({
            tokens,
            notification: message,
        });
        const dead = tokens.filter((_, index) =>
            DEAD.includes(result.responses[index]?.error?.code ?? ""),
        );

        await dropPushTokens(dead);
    } catch (error) {
        console.error("Falha ao enviar notificação:", error);
    }
}
