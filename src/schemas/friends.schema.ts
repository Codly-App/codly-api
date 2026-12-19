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
});
