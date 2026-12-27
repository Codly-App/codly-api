// Contas da dupla: sequência dos dias em que os dois estudaram e andamento da missão da semana.
import type { DocumentData } from "firebase-admin/firestore";
import { duoRules } from "../config/duos";
import { todayKey, weekKey, yesterdayKey } from "./day.service";

export function questOfWeek(week = weekKey()) {
    const weeks = Math.floor(Date.parse(week) / (7 * 24 * 60 * 60 * 1000));

    return duoRules.quests[weeks % duoRules.quests.length];
}

export function weekProgress(duo: DocumentData | undefined): Record<string, number> {
    return duo?.week === weekKey() ? { ...duo.progress } : {};
}

export function duoStreak(duo: DocumentData | undefined): number {
    const day = duo?.streakDay;
    const alive = day === todayKey() || day === yesterdayKey();

    return alive ? Number(duo?.streak ?? 0) : 0;
}

export function afterStudy(
    duo: DocumentData | undefined,
    userId: string,
    friendId: string,
    xpEarned: number,
) {
    const today = todayKey();
    const studied: Record<string, string> = { ...duo?.studied, [userId]: today };
    const bothToday = studied[friendId] === today;
    const newDay = bothToday && duo?.streakDay !== today;
    const quest = questOfWeek();
    const progress = weekProgress(duo);

    progress[userId] = (progress[userId] ?? 0) + (quest.kind === "xp" ? xpEarned : 1);

    const total = (progress[userId] ?? 0) + (progress[friendId] ?? 0);
    const alreadyRewarded = duo?.week === weekKey() && duo?.rewarded === true;
    const reward = !alreadyRewarded && total >= quest.target;

    return {
        reward,
        next: {
            studied,
            streak: newDay ? duoStreak(duo) + 1 : Number(duo?.streak ?? 0),
            streakDay: newDay ? today : (duo?.streakDay ?? null),
            week: weekKey(),
            progress,
            rewarded: alreadyRewarded || reward,
        },
    };
}
