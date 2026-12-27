// Desafio diário: o mesmo para todos, um por dia. Dá XP uma vez e monta o ranking de hoje.
// Fica na frente quem acertou com menos tentativas e, no empate, quem resolveu primeiro.
import { FieldValue, type Timestamp } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { dailyRules } from "../config/daily";
import { db } from "../config/firebase";
import { HttpError } from "../errors/HttpError";
import { currentWeeklyXp, todayKey, weekKey } from "./day.service";
import { toPublicUser } from "./publicUser.service";
import { privacyOf } from "./settings.service";

const DAY_MS = 24 * 60 * 60 * 1000;

export const challengeIndex = (day: string) => Math.floor(Date.parse(day) / DAY_MS) % dailyRules.count;

async function todayRanking(userId: string, day: string) {
    const snapshot = await db.collection(collections.daily).where("day", "==", day).get();
    const rows = snapshot.docs
        .map((doc) => doc.data())
        .sort(
            (a, b) =>
                Number(a.attempts) - Number(b.attempts) ||
                ((a.solvedAt as Timestamp | undefined)?.toMillis() ?? 0) -
                    ((b.solvedAt as Timestamp | undefined)?.toMillis() ?? 0),
        );
    const entries = await Promise.all(
        rows.map(async (row) => {
            const id = String(row.userId);
            const user = (await db.collection(collections.users).doc(id).get()).data();

            if (!user || (id !== userId && !privacyOf(user).showInRanking)) return null;

            return { ...toPublicUser(id, user), attempts: Number(row.attempts), isMe: id === userId };
        }),
    );

    return entries.filter((entry) => entry !== null).map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function getDaily(userId: string) {
    const day = todayKey();
    const ranking = await todayRanking(userId, day);
    const me = ranking.find((entry) => entry.isMe) ?? null;

    return {
        day,
        index: challengeIndex(day),
        solved: me !== null,
        reward: dailyRules.rewardXp,
        ranking: ranking.slice(0, dailyRules.rankingSize),
        me,
    };
}

export async function solveDaily(userId: string, index: number, attempts: number) {
    const day = todayKey();

    if (index !== challengeIndex(day)) throw new HttpError(403, "O desafio de hoje já mudou. Abra a tela de novo.");

    const ref = db.collection(collections.daily).doc(`${day}_${userId}`);
    const statsRef = db.collection(collections.stats).doc(userId);

    return db.runTransaction(async (tx) => {
        const [saved, stats] = await Promise.all([tx.get(ref), tx.get(statsRef)]);

        if (saved.exists) return { xpEarned: 0 };

        tx.set(ref, { userId, day, attempts, solvedAt: FieldValue.serverTimestamp() });
        tx.set(
            statsRef,
            {
                xp: FieldValue.increment(dailyRules.rewardXp),
                weeklyXp: currentWeeklyXp(stats.data()) + dailyRules.rewardXp,
                weeklyXpWeek: weekKey(),
            },
            { merge: true },
        );

        return { xpEarned: dailyRules.rewardXp };
    });
}
