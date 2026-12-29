// Monta o material do Tutor Codly: a teoria das lições já liberadas de um
// curso, para a tela montar as respostas por palavra-chave, sem nenhuma IA.
import { collections } from "../config/collections";
import { db } from "../config/database";
import { HttpError } from "../errors/HttpError";
import { isLocked, requiredPlanOf } from "./courses.service";
import { getUserPlan } from "./subscriptions.service";

export interface TutorChunk {
    lessonId: string;
    title: string;
    text: string;
}

export async function getTutorKnowledge(userId: string, courseId: string) {
    const [courseSnap, progressSnap, lessonsSnap, plan] = await Promise.all([
        db.collection(collections.courses).doc(courseId).get(),
        db.collection(collections.progress).doc(`${userId}_${courseId}`).get(),
        db
            .collection(collections.lessons)
            .where("courseId", "==", courseId)
            .get(),
        getUserPlan(userId),
    ]);

    const course = courseSnap.data();

    if (!course || course.published !== true) {
        throw new HttpError(404, "Curso não encontrado.");
    }

    if (isLocked(plan, requiredPlanOf(course.requiredPlan))) {
        throw new HttpError(403, "Este curso é exclusivo do plano Pro.");
    }

    const progress = progressSnap.data();

    if (progress?.enrolled !== true) {
        throw new HttpError(403, "Adicione o curso antes de usar o tutor.");
    }

    const unlockedOrder = Number(progress.lessonsDone ?? 0) + 1;
    const lessons = lessonsSnap.docs
        .map((doc) => doc.data())
        .filter(
            (lesson) =>
                lesson.published === true &&
                Number(lesson.order) <= unlockedOrder,
        )
        .sort((a, b) => Number(a.order) - Number(b.order));

    const contentsSnap = await Promise.all(
        lessons.map((lesson) =>
            db
                .collection(collections.lessonContents)
                .doc(`${courseId}_${lesson.lessonId}`)
                .get(),
        ),
    );

    const chunks: TutorChunk[] = [];

    lessons.forEach((lesson, index) => {
        const content = contentsSnap[index].data();
        const theory = Array.isArray(content?.theory) ? content.theory : [];

        for (const page of theory) {
            if (!page.title || !page.text) continue;

            chunks.push({
                lessonId: String(lesson.lessonId),
                title: String(page.title),
                text: String(page.text),
            });
        }
    });

    return { courseId, courseName: String(course.title ?? ""), chunks };
}
