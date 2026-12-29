// Lista os cursos com o que está bloqueado e ativa ou remove um curso do aluno.
// As regras de plano e de limite são aplicadas aqui: curso concluído não ocupa vaga.

import { FieldValue } from "../database/values";
import { collections } from "../config/collections";
import { db } from "../config/database";
import { type PlanId, plans } from "../config/plans";
import { HttpError } from "../errors/HttpError";
import { getUserPlan, toPlanId } from "./subscriptions.service";

type LockReason = "plan" | "limit";

export function requiredPlanOf(value: unknown): PlanId {
    return toPlanId(value) ?? "pro";
}

export function isLocked(userPlan: PlanId, requiredPlan: PlanId) {
    return plans.levels[userPlan] < plans.levels[requiredPlan];
}

export function isFinished(lessonsDone: unknown, lessonsTotal: unknown) {
    const total = Number(lessonsTotal ?? 0);

    return total > 0 && Number(lessonsDone ?? 0) >= total;
}

function lockReasonOf(
    userPlan: PlanId,
    requiredPlan: PlanId,
    enrolled: boolean,
    limitReached: boolean,
): LockReason | null {
    if (enrolled) return null;
    if (isLocked(userPlan, requiredPlan)) return "plan";
    if (limitReached) return "limit";

    return null;
}

export async function listCourses(userId: string) {
    const [userPlan, coursesSnap, progressSnap] = await Promise.all([
        getUserPlan(userId),
        db.collection(collections.courses).orderBy("order").get(),
        db.collection(collections.progress).where("userId", "==", userId).get(),
    ]);

    const progressByCourse = new Map(
        progressSnap.docs.map((doc) => [doc.data().courseId as string, doc.data()]),
    );

    const totals = new Map(coursesSnap.docs.map((doc) => [doc.id, doc.data().lessonsTotal]));
    const activeCount = progressSnap.docs.filter((doc) => {
        const { enrolled, courseId, lessonsDone } = doc.data();

        return enrolled === true && !isFinished(lessonsDone, totals.get(courseId as string));
    }).length;
    const limitReached =
        activeCount >= plans.limits[userPlan].maxActiveCourses;

    return coursesSnap.docs
        .filter((doc) => doc.data().published === true)
        .map((doc) => {
            const data = doc.data();
            const progress = progressByCourse.get(doc.id);
            const lessonsTotal: number = data.lessonsTotal ?? 0;
            const requiredPlan = requiredPlanOf(data.requiredPlan);
            const enrolled = progress?.enrolled === true;

            return {
                id: doc.id,
                title: data.title ?? "",
                description: data.description ?? "",
                iconKey: data.iconKey ?? "",
                version: data.version ?? "",
                lessonsTotal,
                lessonsDone: Math.min(progress?.lessonsDone ?? 0, lessonsTotal),
                enrolled,
                requiredPlan,
                lockReason: lockReasonOf(
                    userPlan,
                    requiredPlan,
                    enrolled,
                    limitReached && !isFinished(progress?.lessonsDone, lessonsTotal),
                ),
            };
        });
}

export async function setEnrollment(
    userId: string,
    courseId: string,
    enrolled: boolean,
) {
    const courseSnap = await db
        .collection(collections.courses)
        .doc(courseId)
        .get();
    const course = courseSnap.data();

    if (!course || course.published !== true) {
        throw new HttpError(404, "Curso não encontrado.");
    }

    const userPlan = await getUserPlan(userId);

    if (enrolled && isLocked(userPlan, requiredPlanOf(course.requiredPlan))) {
        throw new HttpError(403, "Este curso é exclusivo do plano Pro.");
    }

    const maxActive = plans.limits[userPlan].maxActiveCourses;
    const courses = await db.collection(collections.courses).get();
    const totals = new Map(courses.docs.map((doc) => [doc.id, doc.data().lessonsTotal]));
    const progressRef = db
        .collection(collections.progress)
        .doc(`${userId}_${courseId}`);
    const activeQuery = db
        .collection(collections.progress)
        .where("userId", "==", userId)
        .where("enrolled", "==", true);

    await db.runTransaction(async (tx) => {
        const snapshot = await tx.get(progressRef);
        const current = snapshot.data();

        if (!enrolled) {
            if (snapshot.exists) {
                tx.set(
                    progressRef,
                    { enrolled: false, updatedAt: FieldValue.serverTimestamp() },
                    { merge: true },
                );
            }
            return;
        }

        if (current?.enrolled !== true && !isFinished(current?.lessonsDone, course.lessonsTotal)) {
            const active = await tx.get(activeQuery);
            const unfinished = active.docs.filter((doc) => {
                const { courseId: id, lessonsDone } = doc.data();

                return !isFinished(lessonsDone, totals.get(id as string));
            });

            if (unfinished.length >= maxActive) {
                throw new HttpError(
                    403,
                    `Você pode fazer até ${maxActive} cursos ao mesmo tempo. Termine um deles para abrir outro.`,
                );
            }
        }

        tx.set(
            progressRef,
            {
                userId,
                courseId,
                enrolled: true,
                lessonsDone: current?.lessonsDone ?? 0,
                enrolledAt: current?.enrolledAt ?? FieldValue.serverTimestamp(),
                updatedAt: FieldValue.serverTimestamp(),
            },
            { merge: true },
        );
    });
}