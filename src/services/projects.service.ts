// Andamento dos projetos guiados: uma etapa por vez, e o XP é dado só ao terminar, uma vez.
import { FieldValue } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { type ProjectId, projectRules } from "../config/projects";
import { HttpError } from "../errors/HttpError";
import { currentWeeklyXp, weekKey } from "./day.service";

export async function listProjects(userId: string) {
    const snapshot = await db.collection(collections.projects).where("userId", "==", userId).get();

    return snapshot.docs.map((doc) => {
        const { projectId, stepsDone } = doc.data();

        return { projectId, stepsDone };
    });
}

export async function saveProjectStep(userId: string, projectId: ProjectId, stepsDone: number) {
    const { courseId, steps } = projectRules.projects[projectId];
    const ref = db.collection(collections.projects).doc(`${userId}_${projectId}`);
    const statsRef = db.collection(collections.stats).doc(userId);
    const enrollment = db.collection(collections.progress).doc(`${userId}_${courseId}`);

    return db.runTransaction(async (tx) => {
        const [saved, stats, course] = await Promise.all([
            tx.get(ref),
            tx.get(statsRef),
            tx.get(enrollment),
        ]);

        if (course.data()?.enrolled !== true) {
            throw new HttpError(403, "Adicione o curso antes de fazer o projeto.");
        }

        const done = Number(saved.data()?.stepsDone ?? 0);

        if (stepsDone > steps || stepsDone > done + 1) {
            throw new HttpError(403, "Conclua a etapa anterior primeiro.");
        }

        if (stepsDone <= done) return { stepsDone: done, xpEarned: 0 };

        const xpEarned = stepsDone === steps ? projectRules.rewardXp : 0;

        tx.set(ref, { userId, projectId, stepsDone, updatedAt: FieldValue.serverTimestamp() });

        if (xpEarned > 0) {
            tx.set(
                statsRef,
                {
                    xp: FieldValue.increment(xpEarned),
                    weeklyXp: currentWeeklyXp(stats.data()) + xpEarned,
                    weeklyXpWeek: weekKey(),
                },
                { merge: true },
            );
        }

        return { stepsDone, xpEarned };
    });
}
