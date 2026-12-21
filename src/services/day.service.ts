// Cuida de datas no horário de Brasília: dia de hoje, ontem e início da semana.
// Usado na sequência diária e no XP da semana.
import type { DocumentData, Timestamp } from "firebase-admin/firestore";
import { levels } from "../config/levels";

const DAY_MS = 24 * 60 * 60 * 1000;

const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: levels.timeZone,
});

export function dayKey(date: Date) {
    return formatter.format(date);
}

export function todayKey() {
    return dayKey(new Date());
}

export function yesterdayKey() {
    return dayKey(new Date(Date.now() - DAY_MS));
}

export function weekKey(date = new Date()) {
    const [year, month, day] = dayKey(date).split("-").map(Number);
    const monday = new Date(Date.UTC(year, month - 1, day));

    monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));

    return monday.toISOString().slice(0, 10);
}

export function toDayKey(value: unknown): string | null {
    if (typeof value === "string") return value;

    if (value && typeof (value as Timestamp).toDate === "function") {
        return dayKey((value as Timestamp).toDate());
    }

    return null;
}
export function currentStreak(stats: DocumentData | undefined): number {
    const last = toDayKey(stats?.lastStudyDate);
    const alive = last === todayKey() || last === yesterdayKey();

    return alive ? Number(stats?.streak ?? 0) : 0;
}

export function currentWeeklyXp(stats: DocumentData | undefined): number {
    return stats?.weeklyXpWeek === weekKey() ? Number(stats?.weeklyXp ?? 0) : 0;
}

export function nextStreak(stats: DocumentData | undefined): number {
    const last = toDayKey(stats?.lastStudyDate);
    const streak = Number(stats?.streak ?? 0);

    if (last === todayKey()) return Math.max(streak, 1);

    return last === yesterdayKey() ? streak + 1 : 1;
}
