// Regras dos planos: gratuito e Pro, dias de teste e limite de cursos em andamento (curso concluído libera a vaga).

export const plans = {
    trialDays: 7,
    defaultPlan: "free",
    trialStatus: "trialing",
    levels: { free: 1, pro: 2 },
    limits: {
        free: { maxActiveCourses: 3 },
        pro: { maxActiveCourses: 3 },
    },
} as const;

export type PlanId = keyof typeof plans.levels;