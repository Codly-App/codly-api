// Rotas da foto de perfil: pedir o endereço de envio e gravar a foto no perfil depois de enviada.
import { Router } from "express";
import type { AvatarContentType } from "../config/avatar";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import { avatarSaveSchema, avatarUploadSchema } from "../schemas/avatar.schema";
import { createAvatarUpload, saveAvatar } from "../services/avatar.service";
import { ensureUser } from "../services/users.service";

export const avatarRouter = Router();

avatarRouter.post("/me/avatar/upload-url", writeLimiter, async (req, res) => {
    const user = req.user;

    if (!user) {
        throw new HttpError(401, "Token não informado.");
    }

    const { contentType } = avatarUploadSchema.parse(req.body);

    await ensureUser(user);

    res.json(await createAvatarUpload(user.id, contentType as AvatarContentType));
});

avatarRouter.put("/me/avatar", writeLimiter, async (req, res) => {
    const user = req.user;

    if (!user) {
        throw new HttpError(401, "Token não informado.");
    }

    const { path } = avatarSaveSchema.parse(req.body);

    res.json(await saveAvatar(user.id, path));
});
