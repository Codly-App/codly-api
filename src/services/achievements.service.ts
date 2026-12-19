import { type AchievementId, achievements } from "../config/achievements";

interface AchievementProgress {
    /** Ids das conquistas que o aluno já tinha. */
    unlocked: readonly string[];
    xp: number;
    totalLessons: number;
    streak: number;
    courseFinished: boolean;
}

function isMet(id: AchievementId, progress: AchievementProgress) {
    if (id === "first-lesson") return progress.totalLessons >= 1;
    if (id === "streak-7") return progress.streak >= 7;
    if (id === "xp-1000") return progress.xp >= 1000;

    return progress.courseFinished;
}

/** Conquistas que o aluno acabou de ganhar (as que já tinha não voltam). */
export function newAchievements(progress: AchievementProgress) {
    return achievements.filter(
        (item) => !progress.unlocked.includes(item.id) && isMet(item.id, progress),
    );
}

/** Todas as conquistas, marcando quais o aluno já tem. */
export function listAchievements(unlocked: readonly string[]) {
    return achievements.map((item) => ({
        ...item,
        unlocked: unlocked.includes(item.id),
    }));
}
