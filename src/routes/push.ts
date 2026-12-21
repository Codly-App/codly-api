// Rotas das notificações: cadastrar e remover o código do aparelho do aluno logado.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import { pushTokenRemoveSchema, pushTokenSchema } from "../schemas/push.schema";
import { removePushToken, savePushToken } from "../services/pushTokens.service";
import { ensureUser } from "../services/users.service";

export const pushRouter = Router();

pushRouter.post("/me/push-token", writeLimiter, async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    const { token, platform } = pushTokenSchema.parse(req.body);

    await ensureUser(user);
    await savePushToken(user.id, token, platform);

    res.status(204).end();
});

pushRouter.delete("/me/push-token", writeLimiter, async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    const { token } = pushTokenRemoveSchema.parse(req.body);

    await removePushToken(user.id, token);

    res.status(204).end();
});
