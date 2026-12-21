// Rotas de amigos e ranking: ver amigos, enviar, aceitar, recusar e desfazer pedidos.
// Também a rota que devolve o ranking por XP.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import {
    friendParamSchema,
    friendRequestSchema,
    rankingQuerySchema,
} from "../schemas/friends.schema";
import {
    removeLink,
    respondToRequest,
    sendRequest,
} from "../services/friendships.service";
import { listFriends } from "../services/friends.service";
import { getRanking } from "../services/ranking.service";

export const friendsRouter = Router();

function requireUser(user: Express.Request["user"]) {
    if (!user) throw new HttpError(401, "Token não informado.");

    return user;
}

friendsRouter.get("/friends", async (req, res) => {
    const user = requireUser(req.user);

    res.json(await listFriends(user.id));
});

friendsRouter.post("/friends/requests", writeLimiter, async (req, res) => {
    const user = requireUser(req.user);
    const { uid } = friendRequestSchema.parse(req.body);

    await sendRequest(user.id, uid);

    res.status(204).end();
});

friendsRouter.post(
    "/friends/requests/:uid/accept",
    writeLimiter,
    async (req, res) => {
        const user = requireUser(req.user);
        const { uid } = friendParamSchema.parse(req.params);

        await respondToRequest(user.id, uid, true);

        res.status(204).end();
    },
);

friendsRouter.post(
    "/friends/requests/:uid/decline",
    writeLimiter,
    async (req, res) => {
        const user = requireUser(req.user);
        const { uid } = friendParamSchema.parse(req.params);

        await respondToRequest(user.id, uid, false);

        res.status(204).end();
    },
);

friendsRouter.delete("/friends/:uid", writeLimiter, async (req, res) => {
    const user = requireUser(req.user);
    const { uid } = friendParamSchema.parse(req.params);

    await removeLink(user.id, uid);

    res.status(204).end();
});

friendsRouter.get("/ranking", async (req, res) => {
    const user = requireUser(req.user);
    const { scope, period } = rankingQuerySchema.parse(req.query);

    res.json(await getRanking(user.id, scope, period));
});
