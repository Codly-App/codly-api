// Prova que o histórico de estudo mostra só as lições do próprio aluno,
// da mais recente para a mais antiga, e que concluir uma lição grava uma entrada.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let listHistory: typeof import("../../src/services/history.service").listHistory;
let completeLesson: typeof import("../../src/services/lessons.service").completeLesson;

before(async () => {
    ({ listHistory } = await import("../../src/services/history.service"));
    ({ completeLesson } = await import("../../src/services/lessons.service"));
});

const at = (ms: number) => ({ toMillis: () => ms });

beforeEach(() => {
    fake.reset();
});

describe("histórico de estudo", () => {
    it("mostra só as lições do próprio aluno, da mais recente para a mais antiga", async () => {
        fake.seed("history", "A_c_l1", { userId: "A", courseId: "c", lessonId: "l1", xp: 10, completedAt: at(1000) });
        fake.seed("history", "A_c_l2", { userId: "A", courseId: "c", lessonId: "l2", xp: 15, hits: 3, total: 3, completedAt: at(2000) });
        fake.seed("history", "B_c_l1", { userId: "B", courseId: "c", lessonId: "l1", xp: 99, completedAt: at(3000) });

        const mine = await listHistory("A", 30);

        assert.deepEqual(mine.map((item) => item.lessonId), ["l2", "l1"]);
        assert.equal(mine[0].hits, 3);
        assert.equal(mine[1].hits, null);
        assert.deepEqual(await listHistory("C", 30), []);
    });

    it("respeita o limite pedido", async () => {
        for (const n of [1, 2, 3]) {
            fake.seed("history", `A_c_l${n}`, { userId: "A", courseId: "c", lessonId: `l${n}`, xp: 10, completedAt: at(n) });
        }

        assert.equal((await listHistory("A", 2)).length, 2);
    });

    it("concluir uma lição grava uma entrada só para quem concluiu", async () => {
        fake.seed("courses", "c", { published: true, requiredPlan: "free", lessonsTotal: 1 });
        fake.seed("lessons", "c_l1", { published: true, order: 1, xp: 10 });
        for (const id of ["A", "B"]) {
            fake.seed("users", id, {});
            fake.seed("progress", `${id}_c`, { userId: id, courseId: "c", enrolled: true, lessonsDone: 0 });
        }

        await completeLesson("A", "c", "l1", { hits: 2, total: 2 });

        const [entry] = await listHistory("A", 30);

        assert.equal(entry.xp, 15);
        assert.equal(entry.hits, 2);
        assert.deepEqual(await listHistory("B", 30), []);
    });
});
