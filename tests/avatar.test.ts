// Testa as contas do caminho da foto de perfil: montar o caminho e recusar
// caminhos de outro aluno, com pastas extras ou com formato não aceito.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { avatarSaveSchema, avatarUploadSchema } from "../src/schemas/avatar.schema";
import { isOwnAvatarPath, newAvatarPath } from "../src/services/avatarPath.service";

describe("caminho da foto", () => {
    it("monta o caminho dentro da pasta do aluno", () => {
        assert.equal(newAvatarPath("abc", "image/png", 123), "abc/123.png");
        assert.equal(newAvatarPath("abc", "image/jpeg", 123), "abc/123.jpg");
        assert.equal(newAvatarPath("abc", "image/webp", 123), "abc/123.webp");
    });

    it("aceita o próprio caminho", () => {
        assert.equal(isOwnAvatarPath("abc", "abc/123.png"), true);
    });

    it("recusa o caminho de outro aluno", () => {
        assert.equal(isOwnAvatarPath("abc", "xyz/123.png"), false);
        assert.equal(isOwnAvatarPath("abc", "abcd/123.png"), false);
    });

    it("recusa pastas extras, volta de pasta e formatos não aceitos", () => {
        assert.equal(isOwnAvatarPath("abc", "abc/../xyz/1.png"), false);
        assert.equal(isOwnAvatarPath("abc", "abc/a/1.png"), false);
        assert.equal(isOwnAvatarPath("abc", "abc/123.gif"), false);
        assert.equal(isOwnAvatarPath("abc", "abc/123.svg"), false);
        assert.equal(isOwnAvatarPath("abc", "abc/nome.png"), false);
    });
});

describe("validação da troca de foto", () => {
    it("aceita só png, jpeg e webp", () => {
        assert.ok(avatarUploadSchema.parse({ contentType: "image/png" }));
        assert.throws(() => avatarUploadSchema.parse({ contentType: "image/svg+xml" }));
        assert.throws(() => avatarUploadSchema.parse({ contentType: "image/gif" }));
    });

    it("recusa campos extras", () => {
        assert.throws(() => avatarUploadSchema.parse({ contentType: "image/png", userId: "x" }));
        assert.throws(() => avatarSaveSchema.parse({ path: "a/1.png", avatar: "http://x" }));
    });
});
