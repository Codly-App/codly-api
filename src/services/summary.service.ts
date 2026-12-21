// Monta o resumo do aluno: XP, nível, XP da semana, sequência, meta do dia,
// conquistas e cursos ativos.
import { FieldValue, type Timestamp } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { levelOf, levels } from "../config/levels";
import { listAchievements } from "./achievements.service";
import { currentWeeklyXp, todayKey, toDayKey, yesterdayKey } from "./day.service";
import { getUserPlan } from "./subscriptions.service";
import { dailyGoalOf } from "./xp.service";

function millisOf(value: unknown): number {
    return value && typeof (value as Timestamp).toMillis === "function"
        ? (value as Timestamp).toMillis()
        : 0;
}

export async function getSummary(userId: string) {
    const [plan, statsSnap, userSnap, progressSnap] = await Promise.all([
        getUserPlan(userId),
        db.collection(collections.stats).doc(userId).get(),
        db.collection(collections.users).doc(userId).get(),
        db
            .collection(collections.progress)
            .where("userId", "==", userId)
            .where("enrolled", "==", true)
            .get(),
    ]);

    const stats = statsSnap.data();
    const user = userSnap.data();

    if (Date.now() - millisOf(user?.lastActiveAt) > levels.activityWriteMs) {
        await userSnap.ref.set(
            { lastActiveAt: FieldValue.serverTimestamp() },
            { merge: true },
        );
    }

    const today = todayKey();
    const yesterday = yesterdayKey();
    const lastStudy = toDayKey(stats?.lastStudyDate);

    const streakAlive = lastStudy === today || lastStudy === yesterday;
    const xp = Number(stats?.xp ?? 0);

    const targetXp = dailyGoalOf(user);
    const earnedXp =
        toDayKey(stats?.dailyXpDate) === today ? Number(stats?.dailyXp ?? 0) : 0;

    const progressDocs = [...progressSnap.docs].sort(
        (a, b) => millisOf(b.data().updatedAt) - millisOf(a.data().updatedAt),
    );

    const courseSnaps = progressDocs.length
        ? await db.getAll(
              ...progressDocs.map((doc) =>
                  db.collection(collections.courses).doc(doc.data().courseId),
              ),
          )
        : [];

    const courses = courseSnaps.flatMap((snap, index) => {
        const data = snap.data();

        if (!data || data.published !== true) return [];

        const lessonsTotal: number = data.lessonsTotal ?? 0;
        const lessonsDone = progressDocs[index].data().lessonsDone ?? 0;

        return [
            {
                id: snap.id,
                title: data.title ?? "",
                iconKey: data.iconKey ?? "",
                lessonsTotal,
                lessonsDone: Math.min(lessonsDone, lessonsTotal),
            },
        ];
    });

    return {
        plan,
        stats: {
            xp,
            streak: streakAlive ? Number(stats?.streak ?? 0) : 0,
            level: levelOf(xp),
            weeklyXp: currentWeeklyXp(stats),
            levelXp: xp % levels.xpPerLevel,
            nextLevelXp: levels.xpPerLevel,
        },
        dailyGoal: { earnedXp, targetXp },
        achievements: listAchievements(
            Array.isArray(stats?.achievements) ? stats.achievements : [],
        ),
        courses,
    };
}