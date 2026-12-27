// Rotas do desafio diário: ver o de hoje com o ranking e registrar o acerto.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import { dailySchema } from "../schemas/practice.schema";
import { getDaily, solveDaily } from "../services/daily.service";
import { ensureUser } from "../services/users.service";

export const dailyRouter = Router();

dailyRouter.get("/me/daily", async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    res.json(await getDaily(user.id));
});

dailyRouter.post("/me/daily", writeLimiter, async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    const { index, attempts } = dailySchema.parse(req.body);

    await ensureUser(user);
    res.json(await solveDaily(user.id, index, attempts));
});
