// Liga o login do Supabase ao aluno. Quem veio do sistema antigo mantém o id que já tinha;
// quem é novo usa o próprio id do login.
import { collections } from "../config/collections";
import { db } from "../config/database";
import { supabase } from "../config/supabase";

const identities = () => db.collection(collections.identities);

export async function findUserId(authId: string): Promise<string> {
    const found = (await identities().doc(authId).get()).data();

    return found?.userId ?? authId;
}

export async function deleteLogin(userId: string, authId: string) {
    const removed = await supabase.auth.admin.deleteUser(authId);

    if (removed.error && removed.error.status !== 404) throw removed.error;

    await identities().doc(authId).delete();
}
