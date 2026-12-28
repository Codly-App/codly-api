// Monta a lista de amigos com XP, nível, XP da semana e sequência.
// Respeita o que cada pessoa escondeu na privacidade.
import type { DocumentData, Timestamp } from "../database/values";
import { collections } from "../config/collections";
import { db } from "../config/database";
import { levelOf, levels } from "../config/levels";
import { currentStreak, currentWeeklyXp } from "./day.service";
import { getLinks } from "./friendships.service";
import { toPublicUser } from "./publicUser.service";
import { privacyOf } from "./settings.service";

function millisOf(value: unknown): number {
    return value && typeof (value as Timestamp).toMillis === "function"
        ? (value as Timestamp).toMillis()
        : 0;
}

async function currentCourseOf(uid: string): Promise<string | null> {
    const progress = await db
        .collection(collections.progress)
        .where("userId", "==", uid)
        .where("enrolled", "==", true)
        .get();

    const latest = [...progress.docs].sort(
        (a, b) => millisOf(b.data().updatedAt) - millisOf(a.data().updatedAt),
    )[0];

    if (!latest) return null;

    const course = await db
        .collection(collections.courses)
        .doc(latest.data().courseId)
        .get();

    return course.data()?.title ?? null;
}

async function buildFriend(uid: string, user: DocumentData | undefined) {
    const privacy = privacyOf(user);
    const [stats, currentCourse] = await Promise.all([
        db.collection(collections.stats).doc(uid).get(),
        privacy.showCurrentCourse ? currentCourseOf(uid) : null,
    ]);
    const online =
        Date.now() - millisOf(user?.lastActiveAt) < levels.onlineWindowMs;
    const lastSeen = millisOf(user?.lastActiveAt);

    return {
        ...toPublicUser(uid, user),
        xp: Number(stats.data()?.xp ?? 0),
        level: levelOf(Number(stats.data()?.xp ?? 0)),
        weeklyXp: currentWeeklyXp(stats.data()),
        online: privacy.showOnlineStatus ? online : null,
        lastSeenAt:
            privacy.showLastSeen && lastSeen > 0 ? new Date(lastSeen).toISOString() : null,
        currentCourse,
        streak: privacy.showStreak ? currentStreak(stats.data()) : null,
    };
}

export async function listFriends(userId: string) {
    const links = await getLinks(userId);
    const ids = [...new Set([...links.friends, ...links.sent, ...links.received])];
    const snaps = ids.length
        ? await db.getAll(
              ...ids.map((id) => db.collection(collections.users).doc(id)),
          )
        : [];
    const users = new Map(snaps.map((snap) => [snap.id, snap.data()]));

    return {
        friends: await Promise.all(
            links.friends.map((uid) => buildFriend(uid, users.get(uid))),
        ),
        received: links.received.map((uid) => toPublicUser(uid, users.get(uid))),
        sent: links.sent.map((uid) => toPublicUser(uid, users.get(uid))),
    };
}
