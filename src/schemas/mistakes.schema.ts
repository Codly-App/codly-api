// Regras de validação dos erros para revisar: posições dos exercícios dentro da lição.
import { z } from "zod";
import { xpRules } from "../config/xp";

export const mistakesSchema = z
    .object({
        indices: z
            .array(z.number().int().min(0).max(xpRules.maxExercises - 1))
            .max(xpRules.maxExercises),
    })
    .strict();
