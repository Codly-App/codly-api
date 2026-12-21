// Dá uma conquista direto ao aluno, sem depender de uma lição.
// Usado, por exemplo, quando alguém aceita a primeira amizade.
import { FieldValue } from "firebase-admin/firestore";
import type { AchievementId } from "../config/achievements";
import { collections } from "../config/collections";
import { db } from "../config/firebase";

export async function grantAchievement(userId: string, id: AchievementId) {
    await db
        .collection(collections.stats)
        .doc(userId)
        .set({ achievements: FieldValue.arrayUnion(id) }, { merge: true });
}
