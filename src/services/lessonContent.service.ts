// Entrega o conteúdo de uma lição (texto e exercícios) só para quem pode fazê-la:
// curso liberado no plano, curso ativo do próprio aluno e lição já liberada na trilha.
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { HttpError } from "../errors/HttpError";
import { isLocked, requiredPlanOf } from "./courses.service";
import { getUserPlan } from "./subscriptions.service";

export async function getLessonContent(
    userId: string,
    courseId: string,
    lessonId: string,
) {
    const key = `${courseId}_${lessonId}`;
    const [lessonSnap, courseSnap, progressSnap, contentSnap, plan] =
        await Promise.all([
            db.collection(collections.lessons).doc(key).get(),
            db.collection(collections.courses).doc(courseId).get(),
            db.collection(collections.progress).doc(`${userId}_${courseId}`).get(),
            db.collection(collections.lessonContents).doc(key).get(),
            getUserPlan(userId),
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

    if (isLocked(plan, requiredPlanOf(course.requiredPlan))) {
        throw new HttpError(403, "Este curso é exclusivo do plano Pro.");
    }

    const progress = progressSnap.data();

    if (progress?.enrolled !== true) {
        throw new HttpError(403, "Adicione o curso antes de fazer as lições.");
    }

    if (Number(lesson.order) > Number(progress.lessonsDone ?? 0) + 1) {
        throw new HttpError(403, "Conclua a lição anterior primeiro.");
    }

    const content = contentSnap.data();

    if (!content) throw new HttpError(404, "Conteúdo da lição não encontrado.");

    return {
        id: lessonId,
        intro: String(content.intro ?? ""),
        exercises: Array.isArray(content.exercises) ? content.exercises : [],
        ...(Array.isArray(content.theory) && { theory: content.theory }),
    };
}
