// Corrige as respostas de uma lição com o conteúdo guardado no banco.
// Exercícios de rodar código chegam como certo ou errado, pois o servidor não executa código de fora.
import { collections } from "../config/collections";
import { db } from "../config/database";
import { HttpError } from "../errors/HttpError";
import type { Answer } from "../schemas/lessons.schema";
import type { DocumentData } from "../database/values";

const sameList = (given: Answer | undefined, expected: unknown[]) =>
    Array.isArray(given) &&
    given.length === expected.length &&
    given.every((item, index) => item === expected[index]);

export function isRight(exercise: DocumentData, answer: Answer | undefined) {
    switch (exercise.kind) {
        case "choice":
            return answer === exercise.options[0];
        case "code":
            return sameList(answer, exercise.blanks);
        case "order":
            return sameList(answer, exercise.items);
        case "match":
            return sameList(answer, exercise.pairs.map((pair: DocumentData) => pair.right));
        case "bug":
            return answer === exercise.bug - 1;
        default:
            return answer === true;
    }
}

export async function gradeLesson(courseId: string, lessonId: string, answers: Answer[]) {
    const key = `${courseId}_${lessonId}`;
    const content = (await db.collection(collections.lessonContents).doc(key).get()).data();

    if (!content) throw new HttpError(404, "Lição não encontrada.");

    const exercises: DocumentData[] = content.exercises ?? [];

    if (answers.length !== exercises.length) {
        throw new HttpError(400, "Responda todos os exercícios da lição.");
    }

    return {
        hits: exercises.filter((exercise, index) => isRight(exercise, answers[index])).length,
        total: exercises.length,
    };
}
