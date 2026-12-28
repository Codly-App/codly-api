// Rota do Tutor Codly: devolve a teoria já liberada de um curso, para a
// tela montar as respostas por palavra-chave.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { courseParamSchema } from "../schemas/courses.schema";
import { getTutorKnowledge } from "../services/tutor.service";

export const tutorRouter = Router();

tutorRouter.get("/me/courses/:courseId/tutor", async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    const { courseId } = courseParamSchema.parse(req.params);

    res.json(await getTutorKnowledge(user.id, courseId));
});
