// Rotas dos certificados do aluno logado: ver os cursos e emitir o de um curso concluído.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import { courseParamSchema } from "../schemas/courses.schema";
import { issueCertificate, listCertificates } from "../services/certificates.service";
import { ensureUser } from "../services/users.service";

export const certificatesRouter = Router();

certificatesRouter.get("/me/certificates", async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    res.json(await listCertificates(user.id));
});

certificatesRouter.post("/me/certificates/:courseId", writeLimiter, async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    const { courseId } = courseParamSchema.parse(req.params);

    await ensureUser(user);
    res.json(await issueCertificate(user.id, courseId));
});
