// Testa as validações do que o app envia: acertos da lição e filtros do ranking.
// Garante que números impossíveis ou campos extras sejam recusados.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rankingQuerySchema } from "../src/schemas/friends.schema";
import { completeLessonBodySchema } from "../src/schemas/lessons.schema";

describe("completeLessonBodySchema", () => {
    it("aceita acertos coerentes", () => {
        assert.deepEqual(completeLessonBodySchema.parse({ hits: 3, total: 4 }), {
            hits: 3,
            total: 4,
        });
    });

    it("recusa acertos maiores que o total", () => {
        assert.throws(() => completeLessonBodySchema.parse({ hits: 5, total: 4 }));
    });

    it("recusa total zero, negativo ou acima de 20", () => {
        assert.throws(() => completeLessonBodySchema.parse({ hits: 0, total: 0 }));
        assert.throws(() => completeLessonBodySchema.parse({ hits: 0, total: 21 }));
        assert.throws(() => completeLessonBodySchema.parse({ hits: -1, total: 4 }));
    });

    it("recusa números quebrados, textos e campos extras", () => {
        assert.throws(() => completeLessonBodySchema.parse({ hits: 1.5, total: 4 }));
        assert.throws(() => completeLessonBodySchema.parse({ hits: "3", total: 4 }));
        assert.throws(() =>
            completeLessonBodySchema.parse({ hits: 3, total: 4, xp: 9999 }),
        );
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
