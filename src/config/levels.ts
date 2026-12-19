export const levels = {
    xpPerLevel: 500,
    defaultDailyGoalXp: 50,
    allowedDailyGoals: [20, 50, 100],
    timeZone: "America/Sao_Paulo",
    // Quem usou o app nos últimos 5 minutos aparece como online
    onlineWindowMs: 5 * 60 * 1000,
    // A atividade é gravada no máximo a cada 2 minutos
    activityWriteMs: 2 * 60 * 1000,
} as const;

export function levelOf(xp: number) {
    return Math.floor(xp / levels.xpPerLevel) + 1;
}