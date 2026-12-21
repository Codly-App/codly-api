// Regras da foto de perfil: em qual pasta do Supabase ela fica, quais formatos aceita e o tamanho máximo.
export const avatar = {
    bucket: "avatars",
    maxBytes: 2 * 1024 * 1024,
    extensions: {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp",
    },
} as const;

export type AvatarContentType = keyof typeof avatar.extensions;
