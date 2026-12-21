// Limites de segurança da API: tamanho do pedido, tempo e quantidade de requisições.

export const security = {
    bodyLimit: "10kb",
    maxTokenLength: 4096,
    requestTimeoutMs: 30_000,
    rateLimit: {
        global: { windowMs: 15 * 60 * 1000, limit: 300 },
        authFailures: { windowMs: 15 * 60 * 1000, limit: 20 },
        user: { windowMs: 60 * 1000, limit: 120 },
        write: { windowMs: 60 * 1000, limit: 30 },
    },
} as const;