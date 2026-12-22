// Envia o lembrete diário de estudo para quem usa o app pelo navegador (PWA).
// No app nativo o próprio celular agenda o lembrete, então ele fica de fora daqui.
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { todayKey, toDayKey } from "./day.service";
import { notifyUser } from "./push.service";
import { listUsersWithWebPush } from "./pushTokens.service";

const MESSAGE = {
    title: "Hora de estudar!",
    body: "Estude um pouco hoje e mantenha sua sequência no Codly.",
};

export async function sendDailyReminders() {
    const today = todayKey();
    const users = await listUsersWithWebPush();
    let reminded = 0;

    for (const userId of users) {
        const stats = await db.collection(collections.stats).doc(userId).get();

        if (toDayKey(stats.data()?.lastStudyDate) === today) continue;

        await notifyUser(userId, "dailyReminder", MESSAGE, "web");
        reminded += 1;
    }

    return { users: users.length, reminded };
}
