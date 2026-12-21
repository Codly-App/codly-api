// Calcula o XP de uma lição: valor base, bônus ou corte pelos acertos
// e bônus da meta do dia. Também descobre a meta diária do aluno.
import type { DocumentData } from "firebase-admin/firestore";
import { levels } from "../config/levels";
import { xpRules } from "../config/xp";

export interface XpInput {
    baseXp: number;
    hits?: number;
    total?: number;
    dailyXpBefore: number;
    dailyGoal: number;
}

export interface XpResult {
    baseXp: number;
    accuracyXp: number;
    dailyGoalBonus: number;
    total: number;
    perfect: boolean;
    dailyGoalReached: boolean;
}

function multiplierOf(accuracy: number | null) {
    if (accuracy === null) return 1;
    if (accuracy >= 1) return xpRules.perfectMultiplier;
    if (accuracy >= xpRules.goodAccuracy) return xpRules.goodMultiplier;

    return xpRules.lowMultiplier;
}

export function dailyGoalOf(user: DocumentData | undefined): number {
    const goal = Number(user?.settings?.preferences?.dailyGoalXp);

    return (levels.allowedDailyGoals as readonly number[]).includes(goal)
        ? goal
        : levels.defaultDailyGoalXp;
}

export function calculateXp(input: XpInput): XpResult {
    const { baseXp, hits, total, dailyXpBefore, dailyGoal } = input;
    const accuracy =
        hits !== undefined && total !== undefined ? hits / total : null;
    const lessonXp = Math.round(baseXp * multiplierOf(accuracy));
    const dailyGoalReached =
        dailyXpBefore < dailyGoal && dailyXpBefore + lessonXp >= dailyGoal;
    const dailyGoalBonus = dailyGoalReached ? xpRules.dailyGoalBonusXp : 0;

    return {
        baseXp,
        accuracyXp: lessonXp - baseXp,
        dailyGoalBonus,
        total: lessonXp + dailyGoalBonus,
        perfect: accuracy === 1,
        dailyGoalReached,
    };
}
