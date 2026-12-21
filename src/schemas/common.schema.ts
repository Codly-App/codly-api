// Regra de validação para ids recebidos na URL.

import { z } from "zod";

export const idParamSchema = z.object({
    id: z
        .string()
        .min(1)
        .max(128)
        .regex(/^[A-Za-z0-9_-]+$/, "ID inválido."),
});