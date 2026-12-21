// Regras de validação da rota de histórico: quantas conclusões o app pode pedir de uma vez.
import { z } from "zod";

export const historyQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(30),
});
