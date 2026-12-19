import type { DocumentData } from "firebase-admin/firestore";

export interface PublicUser {
    uid: string;
    name: string;
    avatarUrl: string | null;
}

/** Só dados públicos: nunca e-mail nem campos internos. */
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
