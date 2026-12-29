// Custo em XP de cada moldura de avatar que a pessoa pode escolher no perfil.

export const avatarFrames = {
    auto: 0,
    none: 0,
    bronze: 2000,
    prata: 4500,
    ouro: 9500,
    diamante: 14500,
} as const;

export type AvatarFrameId = keyof typeof avatarFrames;
