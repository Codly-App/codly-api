// Lista de todas as conquistas do app, com título e descrição.
// A regra de quando cada uma é ganha fica em achievements.service.ts.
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
    {
        id: "perfect-lesson",
        title: "Lição perfeita",
        description: "Acerte todos os exercícios de uma lição.",
    },
    {
        id: "streak-30",
        title: "Um mês seguido",
        description: "Estude 30 dias seguidos.",
    },
    {
        id: "level-5",
        title: "Nível 5",
        description: "Chegue ao nível 5.",
    },
    {
        id: "first-friend",
        title: "Primeiro amigo",
        description: "Faça sua primeira amizade.",
    },
] as const;

export type AchievementId = (typeof achievements)[number]["id"];
