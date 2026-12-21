// Regras de nível, meta diária e tempos de atividade, num só lugar.

export const levels = {
    xpPerLevel: 500,
    defaultDailyGoalXp: 50,
    allowedDailyGoals: [20, 50, 100],
    timeZone: "America/Sao_Paulo",
    onlineWindowMs: 5 * 60 * 1000,
    activityWriteMs: 2 * 60 * 1000,
} as const;

export function levelOf(xp: number) {
    return Math.floor(xp / levels.xpPerLevel) + 1;
}