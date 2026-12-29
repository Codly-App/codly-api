// Lê e grava as opções do aluno (privacidade, preferências e notificações).

import type { DocumentData } from "../database/values";
import { avatarFrames, type AvatarFrameId } from "../config/avatar-frames";
import { collections } from "../config/collections";
import { db } from "../config/database";
import { defaultSettings } from "../config/settings";
import { HttpError } from "../errors/HttpError";
import type { UpdateSettingsInput } from "../schemas/settings.schema";

function withDefaults(saved: DocumentData | undefined) {
    return {
        privacy: { ...defaultSettings.privacy, ...saved?.privacy },
        preferences: { ...defaultSettings.preferences, ...saved?.preferences },
        onboarding: { ...defaultSettings.onboarding, ...saved?.onboarding },
        notifications: {
            ...defaultSettings.notifications,
            ...saved?.notifications,
        },
    };
}

export function privacyOf(userData: DocumentData | undefined) {
    return { ...defaultSettings.privacy, ...userData?.settings?.privacy };
}

export async function getSettings(userId: string) {
    const snapshot = await db.collection(collections.users).doc(userId).get();

    return withDefaults(snapshot.data()?.settings);
}

async function checkAvatarFrameCost(userId: string, frame: AvatarFrameId) {
    const cost = avatarFrames[frame];

    if (cost === 0) return;

    const stats = await db.collection(collections.stats).doc(userId).get();
    const xp = Number(stats.data()?.xp ?? 0);

    if (xp < cost) {
        throw new HttpError(
            403,
            `Essa moldura precisa de ${cost} XP (você tem ${xp} XP).`,
        );
    }
}

export async function updateSettings(
    userId: string,
    patch: UpdateSettingsInput,
) {
    const avatarFrame = patch.preferences?.avatarFrame as
        | AvatarFrameId
        | undefined;

    if (avatarFrame) await checkAvatarFrameCost(userId, avatarFrame);

    await db
        .collection(collections.users)
        .doc(userId)
        .set({ settings: patch }, { merge: true });

    return getSettings(userId);
}