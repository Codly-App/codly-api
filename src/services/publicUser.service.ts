// Transforma o usuário em dados públicos, sem e-mail nem campos internos.

import type { DocumentData } from "firebase-admin/firestore";

export interface PublicUser {
    uid: string;
    name: string;
    avatarUrl: string | null;
}

export function toPublicUser(
    uid: string,
    data: DocumentData | undefined,
): PublicUser {
    return {
        uid,
        name: data?.nome ?? data?.name ?? "",
        avatarUrl: data?.avatar || null,
    };
}
