// Conclui uma lição: confere as regras, calcula o XP e grava progresso, XP,
// sequência, meta do dia, XP da semana e conquistas de uma vez.
import { FieldValue } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { HttpError } from "../errors/HttpError";
import { levelOf } from "../config/levels";
import type { CompleteLessonBody } from "../schemas/lessons.schema";
import { newAchievements } from "./achievements.service";
import { isLocked, requiredPlanOf } from "./courses.service";
import {
    currentWeeklyXp,
    nextFreezes,
    nextStreak,
    toDayKey,
    todayKey,
    weekKey,
} from "./day.service";
import { getUserPlan } from "./subscriptions.service";
import { calculateXp, dailyGoalOf } from "./xp.service";

export async function completeLesson(
    userId: string,
    courseId: string,
    lessonId: string,
    result?: CompleteLessonBody,
) {
    const [lessonSnap, courseSnap, userPlan, userSnap] = await Promise.all([
        db
            .collection(collections.lessons)
            .doc(`${courseId}_${lessonId}`)
            .get(),
        db.collection(collections.courses).doc(courseId).get(),
        getUserPlan(userId),
        db.collection(collections.users).doc(userId).get(),
    ]);

    const lesson = lessonSnap.data();
    const course = courseSnap.data();

    if (
        !lesson ||
        lesson.published !== true ||
        !course ||
        course.published !== true
    ) {
        throw new HttpError(404, "Lição não encontrada.");
    }

    if (isLocked(userPlan, requiredPlanOf(course.requiredPlan))) {
        throw new HttpError(403, "Este curso é exclusivo do plano Pro.");
    }

    const order = Number(lesson.order);
    const baseXp = Number(lesson.xp ?? 0);
    const dailyGoal = dailyGoalOf(userSnap.data());
    const progressRef = db
        .collection(collections.progress)
        .doc(`${userId}_${courseId}`);
    const statsRef = db.collection(collections.stats).doc(userId);
    const historyRef = db
        .collection(collections.history)
        .doc(`${userId}_${courseId}_${lessonId}`);

    return db.runTransaction(async (tx) => {
        const [progressSnap, statsSnap] = await Promise.all([
            tx.get(progressRef),
            tx.get(statsRef),
        ]);
        const progress = progressSnap.data();

        if (progress?.enrolled !== true) {
            throw new HttpError(
                403,
                "Adicione o curso antes de fazer as lições.",
            );
        }

        const done = Number(progress.lessonsDone ?? 0);

        if (order <= done) {
            return {
                xpEarned: 0,
                alreadyDone: true,
                lessonsDone: done,
                newAchievements: [],
                breakdown: { base: 0, accuracy: 0, dailyGoal: 0 },
                level: levelOf(Number(statsSnap.data()?.xp ?? 0)),
                leveledUp: false,
                dailyGoalReached: false,
            };
        }

        if (order > done + 1) {
            throw new HttpError(403, "Conclua a lição anterior primeiro.");
        }

        const stats = statsSnap.data() ?? {};
        const today = todayKey();
        const streak = nextStreak(stats);

        const dailyXp =
            toDayKey(stats.dailyXpDate) === today
                ? Number(stats.dailyXp ?? 0)
                : 0;

        const xp = calculateXp({
            baseXp,
            hits: result?.hits,
            total: result?.total,
            dailyXpBefore: dailyXp,
            dailyGoal,
        });
        const xpBefore = Number(stats.xp ?? 0);
        const xpAfter = xpBefore + xp.total;
        const weeklyXp = currentWeeklyXp(stats) + xp.total;

        const unlocked: string[] = Array.isArray(stats.achievements)
            ? stats.achievements
            : [];
        const earned = newAchievements({
            unlocked,
            xp: xpAfter,
            totalLessons: Number(stats.totalLessons ?? 0) + 1,
            streak,
            courseFinished: order >= Number(course.lessonsTotal ?? 0),
            perfect: xp.perfect,
            level: levelOf(xpAfter),
        });

        tx.set(
            progressRef,
            { lessonsDone: order, updatedAt: FieldValue.serverTimestamp() },
            { merge: true },
        );
        tx.set(historyRef, {
            userId,
            courseId,
            lessonId,
            xp: xp.total,
            hits: result?.hits ?? null,
            total: result?.total ?? null,
            completedAt: FieldValue.serverTimestamp(),
        });
        tx.set(
            statsRef,
            {
                xp: FieldValue.increment(xp.total),
                weeklyXp,
                weeklyXpWeek: weekKey(),
                totalLessons: FieldValue.increment(1),
                streak,
                streakFreezes: nextFreezes(stats),
                lastStudyDate: today,
                dailyXp: dailyXp + xp.total,
                dailyXpDate: today,
                ...(earned.length > 0
                    ? {
                          achievements: FieldValue.arrayUnion(
                              ...earned.map((item) => item.id),
                          ),
                      }
                    : {}),
            },
            { merge: true },
        );

        return {
            xpEarned: xp.total,
            alreadyDone: false,
            lessonsDone: order,
            newAchievements: earned,
            breakdown: {
                base: xp.baseXp,
                accuracy: xp.accuracyXp,
                dailyGoal: xp.dailyGoalBonus,
            },
            level: levelOf(xpAfter),
            leveledUp: levelOf(xpAfter) > levelOf(xpBefore),
            dailyGoalReached: xp.dailyGoalReached,
        };
    });
}