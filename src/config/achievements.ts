export const achievements = [
    {
        id: "first-lesson",
        title: "Primeira lição",
        description: "Conclua sua primeira lição.",
    },
    {
        id: "streak-7",
        title: "Uma semana seguida",
        description: "Estude 7 dias seguidos.",
    },
    {
        id: "xp-1000",
        title: "1000 XP",
        description: "Alcance 1000 XP.",
    },
    {
        id: "course-complete",
        title: "Curso concluído",
        description: "Conclua todas as lições de um curso.",
    },
] as const;

export type AchievementId = (typeof achievements)[number]["id"];
