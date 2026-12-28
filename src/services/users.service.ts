// Cria o aluno no primeiro acesso, guarda o último login e troca o nome.

import { type DocumentData, FieldValue, Timestamp } from "../database/values";
import { collections } from "../config/collections";
import { db } from "../config/database";
import { plans } from "../config/plans";
import { supabase } from "../config/supabase";
import { HttpError } from "../errors/HttpError";

type AuthUser = NonNullable<Express.Request["user"]>;

const DAY_MS = 24 * 60 * 60 * 1000;
const SYNC_INTERVAL_MS = 60 * 60 * 1000;

function toProfile(userId: string, data: DocumentData) {
    return {
        id: userId,
        name: data.nome ?? data.name ?? "",
        email: data.email ?? "",
        photoURL: data.avatar ?? "",
        tema: data.tema ?? "system",
        metaDiaria: data.metaDiaria ?? 1,
    };
}

function needsSync(current: DocumentData | undefined) {
    const lastSyncAt: Timestamp | undefined = current?.lastSyncAt;

    if (!lastSyncAt) return true;

    return Date.now() - lastSyncAt.toMillis() > SYNC_INTERVAL_MS;
}

export async function ensureUser(authUser: AuthUser) {
    const userRef = db.collection(collections.users).doc(authUser.id);
    const statsRef = db.collection(collections.stats).doc(authUser.id);
    const subscriptionRef = db
        .collection(collections.subscriptions)
        .doc(authUser.id);

    const current = (await userRef.get()).data();

    const incomplete =
        (Boolean(authUser.picture) && !current?.avatar) ||
        (Boolean(authUser.name) && !current?.nome);

    if (!needsSync(current) && !incomplete) {
        return toProfile(authUser.id, current ?? {});
    }

    if (!authUser.email) {
        throw new HttpError(400, "Sua conta não tem e-mail cadastrado.");
    }

    await db.runTransaction(async (tx) => {
        const [userDoc, statsDoc, subscriptionDoc] = await Promise.all([
            tx.get(userRef),
            tx.get(statsRef),
            tx.get(subscriptionRef),
        ]);

        const onlyOnCreate = userDoc.exists
            ? {}
            : {
                  nome: authUser.name ?? "",
                  avatar: authUser.picture ?? "",
                  tema: "system",
                  metaDiaria: 1,
                  createdAt: FieldValue.serverTimestamp(),
              };

        tx.set(
            userRef,
            {
                ...onlyOnCreate,
                ...(authUser.picture && !userDoc.data()?.avatar && { avatar: authUser.picture }),
                ...(authUser.name && !userDoc.data()?.nome && { nome: authUser.name }),
                userId: authUser.id,
                email: authUser.email,
                lastSyncAt: FieldValue.serverTimestamp(),
            },
            { merge: true },
        );

        if (!statsDoc.exists) {
            tx.set(statsRef, {
                userId: authUser.id,
                xp: 0,
                streak: 0,
                lastStudyDate: null,
                totalLessons: 0,
            });
        }

        if (!subscriptionDoc.exists) {
            tx.set(subscriptionRef, {
                userId: authUser.id,
                plan: plans.defaultPlan,
                status: plans.trialStatus,
                trialEndsAt: Timestamp.fromMillis(
                    Date.now() + plans.trialDays * DAY_MS,
                ),
                updatedAt: FieldValue.serverTimestamp(),
            });
        }
    });

    const saved = await userRef.get();

    return toProfile(authUser.id, saved.data() ?? {});
}
export async function updateUserName(authUser: AuthUser, name: string) {
    await ensureUser(authUser);

    const userRef = db.collection(collections.users).doc(authUser.id);

    await userRef.set({ nome: name, name }, { merge: true });

    const updated = await supabase.auth.admin.updateUserById(authUser.authId, {
        user_metadata: { full_name: name },
    });

    if (updated.error) throw updated.error;

    const saved = await userRef.get();

    return toProfile(authUser.id, saved.data() ?? {});
}
