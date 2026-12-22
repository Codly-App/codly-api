// Regras de validação do cadastro do aparelho para notificações: o código do aparelho e a plataforma.
import { z } from "zod";

export const pushTokenSchema = z
    .object({
        token: z.string().min(20).max(4096),
        platform: z.enum(["android", "ios", "web"]),
    })
    .strict();

export const pushTokenRemoveSchema = z
    .object({ token: z.string().min(20).max(4096) })
    .strict();
