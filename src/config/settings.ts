import { levels } from "./levels";

export const defaultSettings = {
    privacy: {
        showOnlineStatus: true,
        showCurrentCourse: true,
        showInRanking: true,
        showStreak: true,
        allowFriendRequests: true,
    },
    preferences: {
        dailyGoalXp: levels.defaultDailyGoalXp as number,
        soundEffects: true,
        reduceMotion: false,
    },
    // Primeiro acesso: objetivo e experiência escolhidos no onboarding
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