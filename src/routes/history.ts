// Rota do histórico de estudo: devolve as lições que o aluno já concluiu.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { historyQuerySchema } from "../schemas/history.schema";
import { listHistory } from "../services/history.service";

export const historyRouter = Router();

historyRouter.get("/me/history", async (req, res) => {
    const user = req.user;

    if (!user) {
        throw new HttpError(401, "Token não informado.");
    }

    const { limit } = historyQuerySchema.parse(req.query);

    res.json(await listHistory(user.id, limit));
});
