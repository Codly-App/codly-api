// Regra de validação do id do curso recebido na URL.

import { z } from "zod";

export const courseParamSchema = z.object({
    courseId: z
        .string()
        .min(1)
        .max(128)
        .regex(/^[A-Za-z0-9_-]+$/, "ID inválido."),
});