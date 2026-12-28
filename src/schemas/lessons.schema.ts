// Regras de validação das rotas de lição: ids na URL e as respostas enviadas pelo app.
// Quem conta os acertos é a API; o app não informa quantos acertou.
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

const text = z.string().max(500);
const answerSchema = z.union([text, z.array(text).max(20), z.number().int(), z.boolean()]);

export type Answer = z.infer<typeof answerSchema>;

export const completeLessonBodySchema = z
    .object({ answers: z.array(answerSchema).min(1).max(xpRules.maxExercises) })
    .strict();

export interface CompleteLessonBody {
    hits: number;
    total: number;
}
