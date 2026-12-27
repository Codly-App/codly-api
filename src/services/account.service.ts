// Apaga a conta do aluno e todos os dados dele: banco, fotos e login.

import { collections } from "../config/collections";
import { db, firebaseAuth } from "../config/firebase";
import { supabase } from "../config/supabase";
import { deleteAvatars } from "./avatar.service";
import { deletePushTokens } from "./pushTokens.service";

async function deleteWhere(collection: string, field: string, value: string) {
    const snapshot = await db
        .collection(collection)
        .where(field, "==", value)
        .get();
    const batch = db.batch();

    for (const doc of snapshot.docs) batch.delete(doc.ref);

    await batch.commit();
}

export async function deleteAccount(userId: string) {
    await Promise.all([
        deleteWhere(collections.progress, "userId", userId),
        deleteWhere(collections.history, "userId", userId),
        deleteWhere(collections.mistakes, "userId", userId),
        deleteWhere(collections.projects, "userId", userId),
        deleteWhere(collections.certificates, "userId", userId),
        deleteWhere(collections.reviews, "userId", userId),
        deleteWhere(collections.daily, "userId", userId),
        deleteWhere(collections.duos, "a", userId),
        deleteWhere(collections.duos, "b", userId),
        deleteWhere(collections.friendships, "userId", userId),
        deleteWhere(collections.friendships, "friendId", userId),
        deleteAvatars(userId),
        deletePushTokens(userId),
        db.collection(collections.users).doc(userId).delete(),
        db.collection(collections.stats).doc(userId).delete(),
        db.collection(collections.subscriptions).doc(userId).delete(),
    ]);

    const removed = await supabase
        .from("users")
        .delete()
        .eq("firebase_uid", userId);

    if (removed.error) throw removed.error;

    try {
        await firebaseAuth.deleteUser(userId);
    } catch (error) {
        if ((error as { code?: string }).code !== "auth/user-not-found") {
            throw error;
        }
    }
}
