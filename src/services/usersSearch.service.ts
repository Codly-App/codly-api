import type { DocumentData } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { getLinks, type Relation, relationOf } from "./friendships.service";
import { type PublicUser, toPublicUser } from "./publicUser.service";
import { privacyOf } from "./settings.service";

export interface SearchResult extends PublicUser {
    /** Vínculo com quem fez a busca: para o app mostrar o botão certo. */
    relation: Relation;
}

export async function searchUsers(
    query: string,
    currentUid: string,
): Promise<SearchResult[]> {
    const term = query.trim();

    const [uidDoc, nameDocs, links] = await Promise.all([
        db.collection(collections.users).doc(term).get(),
        db
            .collection(collections.users)
            .orderBy("nome")
            .startAt(term)
            .endAt(`${term}`)
            .limit(20)
            .get(),
        getLinks(currentUid),
    ]);

    const results = new Map<string, SearchResult>();

    function addUser(uid: string, data: DocumentData) {
        if (uid === currentUid) return;

        const relation = relationOf(links, uid);

        // Quem não aceita pedidos só aparece para quem já tem vínculo com ele
        if (relation === "none" && !privacyOf(data).allowFriendRequests) return;

        results.set(uid, { ...toPublicUser(uid, data), relation });
    }

    if (uidDoc.exists) addUser(uidDoc.id, uidDoc.data() ?? {});

    for (const doc of nameDocs.docs) {
        addUser(doc.id, doc.data());
    }

    return [...results.values()].slice(0, 20);
}
