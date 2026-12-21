// Troca da foto de perfil: gera um endereço de envio para o Supabase Storage
// e, depois do envio, grava no perfil o endereço público da foto do próprio aluno.
import { avatar, type AvatarContentType } from "../config/avatar";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { supabase } from "../config/supabase";
import { HttpError } from "../errors/HttpError";
import { isOwnAvatarPath, newAvatarPath } from "./avatarPath.service";

export async function createAvatarUpload(
    userId: string,
    contentType: AvatarContentType,
) {
    const path = newAvatarPath(userId, contentType);
    const { data, error } = await supabase.storage
        .from(avatar.bucket)
        .createSignedUploadUrl(path);

    if (error) {
        throw new HttpError(502, "Não foi possível preparar o envio da foto.");
    }

    return { path, token: data.token };
}

export async function saveAvatar(userId: string, path: string) {
    if (!isOwnAvatarPath(userId, path)) {
        throw new HttpError(400, "Caminho de foto inválido.");
    }

    const found = await supabase.storage.from(avatar.bucket).exists(path);

    if (found.error || !found.data) {
        throw new HttpError(404, "A foto ainda não foi enviada.");
    }

    const { publicUrl } = supabase.storage
        .from(avatar.bucket)
        .getPublicUrl(path).data;

    await db
        .collection(collections.users)
        .doc(userId)
        .set({ avatar: publicUrl }, { merge: true });

    return { photoURL: publicUrl };
}

export async function deleteAvatars(userId: string) {
    const files = await supabase.storage.from(avatar.bucket).list(userId);

    if (files.error || !files.data?.length) return;

    await supabase.storage
        .from(avatar.bucket)
        .remove(files.data.map((file) => `${userId}/${file.name}`));
}
