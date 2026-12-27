// Revisão espaçada: escolhe lições já concluídas que estão na hora de rever.
// Lição concluída que nunca foi revista também entra. Cada aluno só vê e altera as suas.
import { FieldValue } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { reviewRules } from "../config/reviews";
import { HttpError } from "../errors/HttpError";
import { addDays, todayKey } from "./day.service";

const docOf = (userId: string, courseId: string, lessonId: string) =>
    db.collection(collections.reviews).doc(`${userId}_${courseId}_${lessonId}`);

async function doneLessons(userId: string) {
    const progress = await db.collection(collections.progress).where("userId", "==", userId).get();
    const lists = await Promise.all(
        progress.docs
            .filter((doc) => doc.data().enrolled === true)
            .map(async (doc) => {
                const { courseId, lessonsDone } = doc.data();
                const lessons = await db.collection(collections.lessons).where("courseId", "==", courseId).get();

                return lessons.docs
                    .map((lesson) => lesson.data())
                    .filter((lesson) => Number(lesson.order) <= Number(lessonsDone ?? 0))
                    .map((lesson) => ({ courseId: String(courseId), lessonId: String(lesson.lessonId) }));
            }),
    );

    return lists.flat();
}

export async function listDueReviews(userId: string) {
    const [done, saved] = await Promise.all([
        doneLessons(userId),
        db.collection(collections.reviews).where("userId", "==", userId).get(),
    ]);
    const nextOf = new Map(saved.docs.map((doc) => [`${doc.data().courseId}_${doc.data().lessonId}`, String(doc.data().nextDay)]));
    const today = todayKey();

    return done
        .map((item) => ({ ...item, nextDay: nextOf.get(`${item.courseId}_${item.lessonId}`) ?? "" }))
        .filter((item) => item.nextDay <= today)
        .sort((a, b) => a.nextDay.localeCompare(b.nextDay))
        .slice(0, reviewRules.maxDue)
        .map(({ courseId, lessonId }) => ({ courseId, lessonId }));
}

export async function saveReview(userId: string, courseId: string, lessonId: string, correct: boolean) {
    const done = await doneLessons(userId);

    if (!done.some((item) => item.courseId === courseId && item.lessonId === lessonId)) {
        throw new HttpError(403, "Conclua a lição antes de revisar.");
    }

    const ref = docOf(userId, courseId, lessonId);
    const stage = Number((await ref.get()).data()?.stage ?? 0);
    const next = correct ? stage + 1 : 0;
    const days = reviewRules.intervalsDays[Math.min(next, reviewRules.intervalsDays.length - 1)] ?? 1;

    await ref.set({
        userId,
        courseId,
        lessonId,
        stage: next,
        nextDay: addDays(todayKey(), days),
        updatedAt: FieldValue.serverTimestamp(),
    });
}
