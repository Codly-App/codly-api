// Contas simples sobre o caminho da foto de perfil: montar um caminho novo e conferir se um
// caminho recebido é mesmo da pasta do próprio aluno. Não acessa banco, por isso é fácil de testar.
import { type AvatarContentType, avatar } from "../config/avatar";

export function newAvatarPath(
    userId: string,
    contentType: AvatarContentType,
    now = Date.now(),
) {
    return `${userId}/${now}.${avatar.extensions[contentType]}`;
}

export function isOwnAvatarPath(userId: string, path: string) {
    const extensions = Object.values(avatar.extensions).join("|");
    const pattern = new RegExp(`^[A-Za-z0-9_-]+/\\d+\\.(${extensions})$`);

    return pattern.test(path) && path.startsWith(`${userId}/`);
}
