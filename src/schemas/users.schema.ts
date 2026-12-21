// Regra de validação do texto da busca de pessoas.

import { z } from "zod";

export const searchUsersSchema = z.object({
    q: z.string().trim().min(2, "Digite pelo menos 2 caracteres.").max(80),
});
