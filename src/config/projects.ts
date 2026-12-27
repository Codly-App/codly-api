// Projetos guiados que existem no app: curso, número de etapas e XP ao terminar.
// Os ids e o número de etapas são os mesmos dos arquivos de projetos do app.

export const projectRules = {
    rewardXp: 100,
    projects: {
        "sql-relatorio": { courseId: "sql-basico", steps: 4 },
        "js-carrinho": { courseId: "js-basico", steps: 4 },
        "python-notas": { courseId: "python-basico", steps: 4 },
        "web-cartao": { courseId: "html-css", steps: 4 },
    },
} as const;

export type ProjectId = keyof typeof projectRules.projects;
