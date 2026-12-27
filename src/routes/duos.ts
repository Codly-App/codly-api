// Rota que lista as duplas do aluno: sequência juntos e missão da semana com cada amigo.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { listDuos } from "../services/duos.service";

export const duosRouter = Router();

duosRouter.get("/me/duos", async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    res.json(await listDuos(user.id));
});
