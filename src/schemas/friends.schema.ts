// Regras de validação do que chega nas rotas de amigos e ranking.
// Garante que ids e filtros (tipo e período) sejam válidos.
import { z } from "zod";

const uid = z
    .string()
    .min(1)
    .max(128)
    .regex(/^[A-Za-z0-9_-]+$/, "ID inválido.");

export const friendRequestSchema = z.object({ uid }).strict();

export const friendParamSchema = z.object({ uid });

export const rankingQuerySchema = z.object({
    scope: z.enum(["friends", "all"]).default("friends"),
    period: z.enum(["week", "total"]).default("total"),
});
