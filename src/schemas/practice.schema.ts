// Validação do que o app envia na revisão espaçada e no desafio diário.
import { z } from "zod";

export const reviewSchema = z.object({ correct: z.boolean() }).strict();

export const dailySchema = z
    .object({
        index: z.number().int().min(0).max(999),
        attempts: z.number().int().min(1).max(999),
    })
    .strict();
