// Rota pública que confere um certificado pelo código. Mostra só nome, curso e data.
import { Router } from "express";
import { z } from "zod";
import { findCertificate } from "../services/certificates.service";

export const verifyRouter = Router();

const paramSchema = z.object({
    code: z.string().regex(/^[A-Za-z0-9_-]{12}$/, "Código inválido."),
});

verifyRouter.get("/certificates/:code", async (req, res) => {
    const { code } = paramSchema.parse(req.params);

    res.json(await findCertificate(code));
});
