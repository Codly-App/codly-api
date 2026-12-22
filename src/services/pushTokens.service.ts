// Guarda os códigos dos aparelhos do aluno que podem receber notificações.
// Cada código fica em um documento próprio e só o dono consegue remover o seu.
import { createHash } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";

const tokens = () => db.collection(collections.pushTokens);

export const tokenId = (token: string) =>
    createHash("sha256").update(token).digest("hex");

export async function savePushToken(
    userId: string,
    token: string,
    platform: "android" | "ios" | "web",
) {
    await tokens().doc(tokenId(token)).set({
        userId,
        token,
        platform,
        updatedAt: FieldValue.serverTimestamp(),
    });
}

export async function removePushToken(userId: string, token: string) {
    const ref = tokens().doc(tokenId(token));

    if ((await ref.get()).data()?.userId === userId) await ref.delete();
}

export async function listPushTokens(userId: string, platform?: "web") {
    const snapshot = await tokens().where("userId", "==", userId).get();

    return snapshot.docs
        .filter((doc) => !platform || doc.data().platform === platform)
        .map((doc) => doc.data().token as string);
}

export async function listUsersWithWebPush() {
    const snapshot = await tokens().where("platform", "==", "web").get();

    return [...new Set(snapshot.docs.map((doc) => doc.data().userId as string))];
}

export async function dropPushTokens(list: string[]) {
    await Promise.all(list.map((token) => tokens().doc(tokenId(token)).delete()));
}

export async function deletePushTokens(userId: string) {
    await dropPushTokens(await listPushTokens(userId));
}
