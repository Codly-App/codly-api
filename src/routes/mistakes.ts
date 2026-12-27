// Rotas dos erros para revisar: listar, anotar os de uma lição e apagar os que foram acertados.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import { lessonParamSchema } from "../schemas/lessons.schema";
import { mistakesSchema } from "../schemas/mistakes.schema";
import { addMistakes, listMistakes, resolveMistakes } from "../services/mistakes.service";

export const mistakesRouter = Router();

mistakesRouter.get("/me/mistakes", async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    res.json(await listMistakes(user.id));
});

for (const [path, apply] of [
    ["/me/mistakes/:courseId/:lessonId", addMistakes],
    ["/me/mistakes/:courseId/:lessonId/resolve", resolveMistakes],
] as const) {
    mistakesRouter.post(path, writeLimiter, async (req, res) => {
        const user = req.user;

        if (!user) throw new HttpError(401, "Token não informado.");

        const { courseId, lessonId } = lessonParamSchema.parse(req.params);
        const { indices } = mistakesSchema.parse(req.body);

        await apply(user.id, courseId, lessonId, indices);
        res.status(204).end();
    });
}
