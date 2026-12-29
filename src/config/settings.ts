// Valores padrão das opções do aluno: privacidade, preferências, onboarding e notificações.

import { levels } from "./levels";

export const defaultSettings = {
    privacy: {
        showOnlineStatus: true,
        showCurrentCourse: true,
        showInRanking: true,
        showStreak: true,
        showLastSeen: true,
        allowFriendRequests: true,
    },
    preferences: {
        dailyGoalXp: levels.defaultDailyGoalXp as number,
        soundEffects: true,
        reduceMotion: false,
        colorTheme: "purple" as string,
        avatarFrame: "auto" as string,
    },
    onboarding: {
        completed: false,
        goal: "career" as string,
        experience: "none" as string,
    },
    notifications: {
        dailyReminder: true,
        achievements: true,
        friendActivity: true,
    },
};