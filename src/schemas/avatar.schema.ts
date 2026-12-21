// Regras de validação da troca de foto: formato da imagem aceito e o caminho do arquivo enviado.
import { z } from "zod";
import { avatar } from "../config/avatar";

const types = Object.keys(avatar.extensions) as [string, ...string[]];

export const avatarUploadSchema = z.object({ contentType: z.enum(types) }).strict();

export const avatarSaveSchema = z
    .object({ path: z.string().min(3).max(200) })
    .strict();
