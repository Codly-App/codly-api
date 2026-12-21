// Regras de validação das rotas de lição: ids na URL e os acertos enviados pelo app.
// Os acertos têm limite para ninguém ganhar bônus a mais.
import { z } from "zod";
import { xpRules } from "../config/xp";
import { courseParamSchema } from "./courses.schema";

export const lessonParamSchema = courseParamSchema.extend({
    lessonId: z
        .string()
        .min(1)
        .max(128)
        .regex(/^[A-Za-z0-9_-]+$/, "ID inválido."),
});

export const completeLessonBodySchema = z
    .object({
        hits: z.number().int().min(0),
        total: z.number().int().min(1).max(xpRules.maxExercises),
    })
    .strict()
    .refine((body) => body.hits <= body.total, "Acertos maiores que o total.");

export type CompleteLessonBody = z.infer<typeof completeLessonBodySchema>;
