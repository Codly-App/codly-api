import { collections } from "../config/collections";
import { db, firebaseAuth } from "../config/firebase";
import { supabase } from "../config/supabase";
import { deleteAvatars } from "./avatar.service";

async function deleteWhere(collection: string, field: string, value: string) {
    const snapshot = await db
        .collection(collection)
        .where(field, "==", value)
        .get();
    const batch = db.batch();

    for (const doc of snapshot.docs) batch.delete(doc.ref);

    await batch.commit();
}

/**
 * Apaga a conta e todos os dados do usuário: Firestore, Supabase e login.
 * O login (Firebase Auth) é o último passo, para dar para tentar de novo se algo falhar.
 */
export async function deleteAccount(userId: string) {
    await Promise.all([
        deleteWhere(collections.progress, "userId", userId),
        deleteWhere(collections.history, "userId", userId),
        deleteWhere(collections.friendships, "userId", userId),
        deleteWhere(collections.friendships, "friendId", userId),
        deleteAvatars(userId),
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
        // Se o login já foi apagado numa tentativa anterior, está tudo certo
        if ((error as { code?: string }).code !== "auth/user-not-found") {
            throw error;
        }
    }
}
