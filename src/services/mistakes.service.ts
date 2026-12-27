// Guarda quais exercícios o aluno errou, para revisar depois. Só o próprio aluno vê os seus.
import { FieldValue } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";

const docOf = (userId: string, courseId: string, lessonId: string) =>
    db.collection(collections.mistakes).doc(`${userId}_${courseId}_${lessonId}`);

async function save(userId: string, courseId: string, lessonId: string, indices: number[]) {
    const ref = docOf(userId, courseId, lessonId);

    if (indices.length === 0) {
        await ref.delete();
        return;
    }

    await ref.set({
        userId,
        courseId,
        lessonId,
        indices,
        updatedAt: FieldValue.serverTimestamp(),
    });
}

async function savedOf(userId: string, courseId: string, lessonId: string) {
    const data = (await docOf(userId, courseId, lessonId).get()).data();

    return Array.isArray(data?.indices) ? (data.indices as number[]) : [];
}

export async function addMistakes(userId: string, courseId: string, lessonId: string, wrong: number[]) {
    const all = new Set([...(await savedOf(userId, courseId, lessonId)), ...wrong]);

    await save(userId, courseId, lessonId, [...all].sort((a, b) => a - b));
}

export async function resolveMistakes(userId: string, courseId: string, lessonId: string, right: number[]) {
    const left = (await savedOf(userId, courseId, lessonId)).filter((index) => !right.includes(index));

    await save(userId, courseId, lessonId, left);
}

export async function listMistakes(userId: string) {
    const snapshot = await db.collection(collections.mistakes).where("userId", "==", userId).get();

    return snapshot.docs.map((doc) => {
        const { courseId, lessonId, indices } = doc.data();

        return { courseId, lessonId, indices };
    });
}
