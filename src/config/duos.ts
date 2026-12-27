// Regras das missões em dupla: o que os dois amigos precisam fazer na semana e o prêmio.

export const duoRules = {
    rewardXp: 50,
    maxFriends: 50,
    quests: [
        { kind: "lessons", target: 10, title: "Façam 10 lições juntos nesta semana" },
        { kind: "xp", target: 300, title: "Juntem 300 XP nesta semana" },
    ],
} as const;

export type DuoQuest = (typeof duoRules.quests)[number];
