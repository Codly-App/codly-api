// Sequência em dupla e missões com amigos: registra o estudo de cada um e lista as duplas.
// O prêmio da missão é dado aos dois de uma vez, só uma vez por semana.
import { FieldValue } from "firebase-admin/firestore";
import { duoRules } from "../config/duos";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { currentWeeklyXp, todayKey, weekKey } from "./day.service";
import { duoId } from "./duoId";
import { afterStudy, duoStreak, questOfWeek, weekProgress } from "./duoState";
import { getLinks } from "./friendships.service";
import { toPublicUser } from "./publicUser.service";
import { notifyUser } from "./push.service";
import { privacyOf } from "./settings.service";

async function studyTogether(userId: string, friendId: string, xpEarned: number) {
    const ref = db.collection(collections.duos).doc(duoId(userId, friendId));
    const stats = [userId, friendId].map((id) => db.collection(collections.stats).doc(id));

    return db.runTransaction(async (tx) => {
        const [duo, ...snaps] = await Promise.all([tx.get(ref), ...stats.map((doc) => tx.get(doc))]);
        const { next, reward } = afterStudy(duo.data(), userId, friendId, xpEarned);
        const [a, b] = [userId, friendId].sort();

        tx.set(ref, { a, b, ...next });

        if (reward) {
            stats.forEach((doc, index) => {
                tx.set(
                    doc,
                    {
                        xp: FieldValue.increment(duoRules.rewardXp),
                        weeklyXp: currentWeeklyXp(snaps[index]?.data()) + duoRules.rewardXp,
                        weeklyXpWeek: weekKey(),
                    },
                    { merge: true },
                );
            });
        }

        return reward;
    });
}

export async function recordDuoStudy(userId: string, xpEarned: number) {
    try {
        const { friends } = await getLinks(userId);

        for (const friendId of friends.slice(0, duoRules.maxFriends)) {
            if (!(await studyTogether(userId, friendId, xpEarned))) continue;

            const message = {
                title: "Missão em dupla concluída",
                body: `Vocês ganharam ${duoRules.rewardXp} XP cada.`,
            };

            await Promise.all(
                [userId, friendId].map((id) => notifyUser(id, "friendActivity", message)),
            );
        }
    } catch (error) {
        console.error("Falha ao atualizar as duplas:", error);
    }
}

export async function listDuos(userId: string) {
    const { friends } = await getLinks(userId);
    const quest = questOfWeek();
    const mine = await db.collection(collections.users).doc(userId).get();

    return Promise.all(
        friends.slice(0, duoRules.maxFriends).map(async (friendId) => {
            const [user, duo] = await Promise.all([
                db.collection(collections.users).doc(friendId).get(),
                db.collection(collections.duos).doc(duoId(userId, friendId)).get(),
            ]);
            const data = duo.data();
            const progress = weekProgress(data);
            const { name, avatarUrl } = toPublicUser(friendId, user.data());
            const visible = privacyOf(user.data()).showStreak && privacyOf(mine.data()).showStreak;
            const own = progress[userId] ?? 0;
            const theirs = progress[friendId] ?? 0;

            return {
                friendId,
                name,
                avatarUrl,
                streak: visible ? duoStreak(data) : null,
                studiedToday: data?.studied?.[userId] === todayKey(),
                friendStudiedToday: visible ? data?.studied?.[friendId] === todayKey() : null,
                quest: {
                    title: quest.title,
                    target: quest.target,
                    mine: own,
                    theirs,
                    completed: own + theirs >= quest.target,
                    reward: duoRules.rewardXp,
                },
            };
        }),
    );
}
