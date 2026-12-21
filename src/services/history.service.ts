// Lista o histórico de estudo do aluno: cada lição concluída, com XP, acertos e data.
// Só devolve dados do próprio aluno, da mais recente para a mais antiga.
import { collections } from "../config/collections";
import { db } from "../config/firebase";

function millisOf(value: unknown): number {
    return value && typeof (value as { toMillis?: unknown }).toMillis === "function"
        ? (value as { toMillis: () => number }).toMillis()
        : 0;
}

export async function listHistory(userId: string, limit: number) {
    const snapshot = await db
        .collection(collections.history)
        .where("userId", "==", userId)
        .get();

    return snapshot.docs
        .map((doc) => {
            const data = doc.data();

            return {
                courseId: String(data.courseId ?? ""),
                lessonId: String(data.lessonId ?? ""),
                xp: Number(data.xp ?? 0),
                hits: typeof data.hits === "number" ? data.hits : null,
                total: typeof data.total === "number" ? data.total : null,
                completedAt: millisOf(data.completedAt),
            };
        })
        .sort((a, b) => b.completedAt - a.completedAt)
        .slice(0, limit)
        .map((item) => ({
            ...item,
            completedAt: new Date(item.completedAt).toISOString(),
        }));
}
