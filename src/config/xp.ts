// Regras de XP em um só lugar: bônus por acertar, limite de exercícios
// e bônus por bater a meta do dia.
export const xpRules = {
    perfectMultiplier: 1.5,
    goodMultiplier: 1,
    lowMultiplier: 0.5,
    goodAccuracy: 0.6,
    dailyGoalBonusXp: 10,
    maxExercises: 20,
} as const;
