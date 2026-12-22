// Prova que o conteúdo das lições só é entregue a quem pode fazê-las:
// curso ativo do próprio aluno, plano certo e lição já liberada na trilha.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let getLessonContent: typeof import("../../src/services/lessonContent.service").getLessonContent;
let HttpError: typeof import("../../src/errors/HttpError").HttpError;

before(async () => {
    ({ getLessonContent } = await import("../../src/services/lessonContent.service"));
    ({ HttpError } = await import("../../src/errors/HttpError"));
});

const status = (code: number) => (error: unknown) =>
    error instanceof HttpError && error.status === code;

function seed(requiredPlan = "free") {
    fake.seed("courses", "c", { published: true, requiredPlan, lessonsTotal: 2 });
    for (const [n, order] of [["l1", 1], ["l2", 2]] as const) {
        fake.seed("lessons", `c_${n}`, { published: true, order });
        fake.seed("lessonContents", `c_${n}`, {
            intro: `intro ${n}`,
            exercises: [{ kind: "choice", prompt: "p", options: ["a", "b"], explanation: "e" }],
        });
    }
    fake.seed("progress", "A_c", { userId: "A", courseId: "c", enrolled: true, lessonsDone: 0 });
}

beforeEach(() => {
    fake.reset();
    seed();
});

describe("conteúdo da lição", () => {
    it("entrega o conteúdo da lição liberada ao aluno do curso", async () => {
        const content = await getLessonContent("A", "c", "l1");

        assert.equal(content.intro, "intro l1");
        assert.equal(content.exercises.length, 1);
    });

    it("entrega a explicação quando a lição tem uma, e omite quando não tem", async () => {
        assert.equal("theory" in (await getLessonContent("A", "c", "l1")), false);

        fake.seed("lessonContents", "c_l1", { intro: "i", theory: [{ title: "t", text: "x" }], exercises: [] });

        assert.deepEqual((await getLessonContent("A", "c", "l1")).theory, [{ title: "t", text: "x" }]);
    });

    it("o curso ativo de um aluno não libera o conteúdo para outro", async () => {
        await assert.rejects(getLessonContent("B", "c", "l1"), status(403));
    });

    it("não entrega lição que ainda está bloqueada na trilha", async () => {
        await assert.rejects(getLessonContent("A", "c", "l2"), status(403));
    });

    it("entrega a lição seguinte depois de concluir a anterior", async () => {
        fake.seed("progress", "A_c", { userId: "A", courseId: "c", enrolled: true, lessonsDone: 1 });

        assert.equal((await getLessonContent("A", "c", "l2")).intro, "intro l2");
    });

    it("não entrega conteúdo de curso Pro para o plano grátis", async () => {
        seed("pro");

        await assert.rejects(getLessonContent("A", "c", "l1"), status(403));
    });

    it("responde 404 quando a lição ou o conteúdo não existem", async () => {
        await assert.rejects(getLessonContent("A", "c", "nada"), status(404));

        fake.reset();
        seed();
        fake.seed("lessonContents", "c_l1", undefined as never);
        await assert.rejects(getLessonContent("A", "c", "l1"), status(404));
    });
});
