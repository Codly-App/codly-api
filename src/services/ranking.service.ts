// Monta o ranking por XP, entre amigos ou geral, da semana ou de sempre.
// Quem desligou o ranking na privacidade não aparece.
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { levelOf } from "../config/levels";
import { currentWeeklyXp } from "./day.service";
import { getLinks } from "./friendships.service";
import { toPublicUser } from "./publicUser.service";
import { privacyOf } from "./settings.service";

export type RankingScope = "friends" | "all";
export type RankingPeriod = "week" | "total";

const TOP_ALL = 20;
const CANDIDATES = 100;

async function candidateIds(userId: string, scope: RankingScope) {
    if (scope === "friends") {
        const links = await getLinks(userId);

        return [userId, ...links.friends];
    }

    const top = await db
        .collection(collections.stats)
        .orderBy("xp", "desc")
        .limit(CANDIDATES)
        .get();

    return top.docs.map((doc) => doc.id);
}

export async function getRanking(
    userId: string,
    scope: RankingScope,
    period: RankingPeriod = "total",
) {
    const ids = [...new Set(await candidateIds(userId, scope))];

    if (ids.length === 0) return { scope, period, entries: [], me: null };

    const [userSnaps, statsSnaps] = await Promise.all([
        db.getAll(...ids.map((id) => db.collection(collections.users).doc(id))),
        db.getAll(...ids.map((id) => db.collection(collections.stats).doc(id))),
    ]);
    const totalById = new Map(
        statsSnaps.map((snap) => [snap.id, Number(snap.data()?.xp ?? 0)]),
    );
    const weekById = new Map(
        statsSnaps.map((snap) => [snap.id, currentWeeklyXp(snap.data())]),
    );
    const xpById = period === "week" ? weekById : totalById;

    const sorted = userSnaps
        .filter(
            (snap) =>
                snap.exists &&
                (snap.id === userId || privacyOf(snap.data()).showInRanking),
        )
        .map((snap) => ({
            ...toPublicUser(snap.id, snap.data()),
            xp: xpById.get(snap.id) ?? 0,
        }))
        .sort((a, b) => b.xp - a.xp)
        .map((entry, index) => ({
            ...entry,
            rank: index + 1,
            totalXp: totalById.get(entry.uid) ?? 0,
            level: levelOf(totalById.get(entry.uid) ?? 0),
            isMe: entry.uid === userId,
        }));

    const entries = scope === "all" ? sorted.slice(0, TOP_ALL) : sorted;

    return { scope, period, entries, me: sorted.find((entry) => entry.isMe) ?? null };
}
