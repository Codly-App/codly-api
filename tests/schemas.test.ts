// Testa as validações do que o app envia: acertos da lição e filtros do ranking.
// Garante que números impossíveis ou campos extras sejam recusados.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rankingQuerySchema } from "../src/schemas/friends.schema";
import { completeLessonBodySchema } from "../src/schemas/lessons.schema";

describe("completeLessonBodySchema", () => {
    it("aceita respostas de todos os formatos", () => {
        const body = { answers: ["a", ["a", "b"], 1, true] };

        assert.deepEqual(completeLessonBodySchema.parse(body), body);
    });

    it("recusa lista vazia, grande demais ou textos enormes", () => {
        assert.throws(() => completeLessonBodySchema.parse({ answers: [] }));
        assert.throws(() => completeLessonBodySchema.parse({ answers: Array(21).fill("a") }));
        assert.throws(() => completeLessonBodySchema.parse({ answers: ["a".repeat(501)] }));
    });

    it("recusa acertos prontos, XP e campos extras", () => {
        assert.throws(() => completeLessonBodySchema.parse({ hits: 3, total: 4 }));
        assert.throws(() => completeLessonBodySchema.parse({ answers: ["a"], xp: 9999 }));
    });
});

describe("rankingQuerySchema", () => {
    it("usa amigos e total como padrão", () => {
        assert.deepEqual(rankingQuerySchema.parse({}), {
            scope: "friends",
            period: "total",
        });
    });

    it("aceita a semana e o geral", () => {
        assert.deepEqual(rankingQuerySchema.parse({ scope: "all", period: "week" }), {
            scope: "all",
            period: "week",
        });
    });

    it("recusa valores desconhecidos", () => {
        assert.throws(() => rankingQuerySchema.parse({ scope: "mundo" }));
        assert.throws(() => rankingQuerySchema.parse({ period: "ano" }));
    });
});
