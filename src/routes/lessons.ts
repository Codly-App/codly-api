// Rota que conclui uma lição. Recebe os acertos do aluno e devolve o XP ganho,
// o nível e as conquistas novas.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import {
    completeLessonBodySchema,
    lessonParamSchema,
} from "../schemas/lessons.schema";
import { getLessonContent } from "../services/lessonContent.service";
import { notifyUser } from "../services/push.service";
import { recordDuoStudy } from "../services/duos.service";
import { completeLesson } from "../services/lessons.service";
import { ensureUser } from "../services/users.service";

export const lessonsRouter = Router();

lessonsRouter.get(
    "/me/courses/:courseId/lessons/:lessonId",
    async (req, res) => {
        const user = req.user;

        if (!user) {
            throw new HttpError(401, "Token não informado.");
        }

        const { courseId, lessonId } = lessonParamSchema.parse(req.params);

        res.json(await getLessonContent(user.id, courseId, lessonId));
    },
);

lessonsRouter.post(
    "/me/courses/:courseId/lessons/:lessonId/complete",
    writeLimiter,
    async (req, res) => {
        const user = req.user;

        if (!user) {
            throw new HttpError(401, "Token não informado.");
        }

        const { courseId, lessonId } = lessonParamSchema.parse(req.params);

        const hasBody =
            req.body && typeof req.body === "object" && Object.keys(req.body).length > 0;
        const result = hasBody
            ? completeLessonBodySchema.parse(req.body)
            : undefined;

        await ensureUser(user);

        const done = await completeLesson(user.id, courseId, lessonId, result);

        if (!done.alreadyDone) await recordDuoStudy(user.id, done.xpEarned);

        if (done.newAchievements.length > 0) {
            await notifyUser(user.id, "achievements", {
                title: "Nova conquista",
                body: "Você desbloqueou uma conquista no Codly.",
            });
        }

        res.json(done);
    },
);