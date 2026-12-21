// Decide quais conquistas o aluno ganhou e as lista com as que ele já tem.
// Também dá conquistas diretas, como a do primeiro amigo.
import { FieldValue } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { type AchievementId, achievements } from "../config/achievements";

interface AchievementProgress {
    unlocked: readonly string[];
    xp: number;
    totalLessons: number;
    streak: number;
    courseFinished: boolean;
    perfect: boolean;
    level: number;
}

function isMet(id: AchievementId, progress: AchievementProgress) {
    if (id === "first-lesson") return progress.totalLessons >= 1;
    if (id === "streak-7") return progress.streak >= 7;
    if (id === "streak-30") return progress.streak >= 30;
    if (id === "perfect-lesson") return progress.perfect;
    if (id === "level-5") return progress.level >= 5;
    if (id === "xp-1000") return progress.xp >= 1000;

    if (id === "first-friend") return false;

    return progress.courseFinished;
}

export function newAchievements(progress: AchievementProgress) {
    return achievements.filter(
        (item) => !progress.unlocked.includes(item.id) && isMet(item.id, progress),
    );
}

export function listAchievements(unlocked: readonly string[]) {
    return achievements.map((item) => ({
        ...item,
        unlocked: unlocked.includes(item.id),
    }));
}

export async function grantAchievement(userId: string, id: AchievementId) {
    await db
        .collection(collections.stats)
        .doc(userId)
        .set({ achievements: FieldValue.arrayUnion(id) }, { merge: true });
}
