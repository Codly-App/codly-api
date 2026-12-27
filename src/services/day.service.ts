// Cuida de datas no horário de Brasília: dia de hoje, ontem e início da semana.
// Usado na sequência diária e no XP da semana.
import type { DocumentData, Timestamp } from "firebase-admin/firestore";
import { levels } from "../config/levels";
import { streakRules } from "../config/streak";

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

export function addDays(day: string, days: number) {
    return new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);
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
// Dias sem estudar entre o último estudo e hoje (0 se estudou hoje ou ontem).
export function missedDays(stats: DocumentData | undefined): number {
    const last = toDayKey(stats?.lastStudyDate);

    if (!last) return Number.POSITIVE_INFINITY;

    const days = Math.round((Date.parse(todayKey()) - Date.parse(last)) / DAY_MS);

    return Math.max(days - 1, 0);
}

export function freezesOf(stats: DocumentData | undefined): number {
    return Number(stats?.streakFreezes ?? streakRules.startFreezes);
}

export function currentStreak(stats: DocumentData | undefined): number {
    return missedDays(stats) <= freezesOf(stats) ? Number(stats?.streak ?? 0) : 0;
}

export function freezesLeft(stats: DocumentData | undefined): number {
    const missed = missedDays(stats);
    const freezes = freezesOf(stats);

    return missed <= freezes ? freezes - missed : freezes;
}

export function currentWeeklyXp(stats: DocumentData | undefined): number {
    return stats?.weeklyXpWeek === weekKey() ? Number(stats?.weeklyXp ?? 0) : 0;
}

export function nextStreak(stats: DocumentData | undefined): number {
    const last = toDayKey(stats?.lastStudyDate);

    if (last === todayKey()) return Math.max(Number(stats?.streak ?? 0), 1);

    return currentStreak(stats) + 1;
}

// Protetores depois de estudar: gasta os dias perdidos e ganha um a cada 7 dias de sequência.
export function nextFreezes(stats: DocumentData | undefined): number {
    if (toDayKey(stats?.lastStudyDate) === todayKey()) return freezesOf(stats);

    const earned = nextStreak(stats) % streakRules.daysPerFreeze === 0 ? 1 : 0;

    return Math.min(freezesLeft(stats) + earned, streakRules.maxFreezes);
}
