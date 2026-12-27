// Rotas da revisão espaçada: o que está na hora de rever e o resultado de cada lição.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import { lessonParamSchema } from "../schemas/lessons.schema";
import { reviewSchema } from "../schemas/practice.schema";
import { listDueReviews, saveReview } from "../services/reviews.service";

export const reviewsRouter = Router();

reviewsRouter.get("/me/reviews", async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    res.json(await listDueReviews(user.id));
});

reviewsRouter.post("/me/reviews/:courseId/:lessonId", writeLimiter, async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    const { courseId, lessonId } = lessonParamSchema.parse(req.params);
    const { correct } = reviewSchema.parse(req.body);

    await saveReview(user.id, courseId, lessonId, correct);
    res.status(204).end();
});
