import { FieldValue } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { HttpError } from "../errors/HttpError";
import { privacyOf } from "./settings.service";

export type Relation = "none" | "friend" | "sent" | "received";

export interface FriendLinks {
    friends: string[];
    sent: string[];
    received: string[];
}

const friendships = () => db.collection(collections.friendships);

// O pedido guarda quem enviou (userId) e quem recebeu (friendId)
const idOf = (from: string, to: string) => `${from}_${to}`;

/** Todos os vínculos do usuário: amigos, pedidos enviados e pedidos recebidos. */
export async function getLinks(userId: string): Promise<FriendLinks> {
    const [made, got] = await Promise.all([
        friendships().where("userId", "==", userId).get(),
        friendships().where("friendId", "==", userId).get(),
    ]);
    const links: FriendLinks = { friends: [], sent: [], received: [] };

    for (const doc of made.docs) {
        const data = doc.data();

        (data.status === "accepted" ? links.friends : links.sent).push(
            data.friendId as string,
        );
    }

    for (const doc of got.docs) {
        const data = doc.data();

        (data.status === "accepted" ? links.friends : links.received).push(
            data.userId as string,
        );
    }

    return links;
}

export function relationOf(links: FriendLinks, uid: string): Relation {
    if (links.friends.includes(uid)) return "friend";
    if (links.sent.includes(uid)) return "sent";
    if (links.received.includes(uid)) return "received";

    return "none";
}

export async function respondToRequest(
    userId: string,
    fromId: string,
    accept: boolean,
) {
    const ref = friendships().doc(idOf(fromId, userId));
    const snapshot = await ref.get();

    if (snapshot.data()?.status !== "pending") {
        throw new HttpError(404, "Pedido não encontrado.");
    }

    if (accept) {
        await ref.update({
            status: "accepted",
            acceptedAt: FieldValue.serverTimestamp(),
        });
    } else {
        await ref.delete();
    }
}

export async function sendRequest(userId: string, targetId: string) {
    if (userId === targetId) {
        throw new HttpError(400, "Você não pode adicionar a si mesmo.");
    }

    const target = await db.collection(collections.users).doc(targetId).get();

    if (!target.exists) throw new HttpError(404, "Usuário não encontrado.");

    if (!privacyOf(target.data()).allowFriendRequests) {
        throw new HttpError(403, "Esta pessoa não aceita pedidos de amizade.");
    }

    const relation = relationOf(await getLinks(userId), targetId);

    if (relation === "friend" || relation === "sent") {
        throw new HttpError(
            409,
            "Vocês já são amigos ou o pedido já foi enviado.",
        );
    }

    // A outra pessoa já tinha pedido: aceitar o pedido dela
    if (relation === "received") {
        await respondToRequest(userId, targetId, true);
        return;
    }

    await friendships().doc(idOf(userId, targetId)).set({
        userId,
        friendId: targetId,
        status: "pending",
        createdAt: FieldValue.serverTimestamp(),
    });
}

/** Desfaz a amizade, cancela um pedido enviado ou recusa um recebido. */
export async function removeLink(userId: string, otherId: string) {
    await Promise.all([
        friendships().doc(idOf(userId, otherId)).delete(),
        friendships().doc(idOf(otherId, userId)).delete(),
    ]);
}
