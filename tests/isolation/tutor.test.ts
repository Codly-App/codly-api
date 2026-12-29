// Prova que o Tutor Codly só entrega a teoria das lições já liberadas de um
// curso, só para quem está matriculado e com o plano certo.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeDatabase } from "../helpers/fakeDatabase";

const fake = installFakeDatabase();
let getTutorKnowledge: typeof import("../../src/services/tutor.service").getTutorKnowledge;
let HttpError: typeof import("../../src/errors/HttpError").HttpError;

before(async () => {
    ({ getTutorKnowledge } = await import("../../src/services/tutor.service"));
    ({ HttpError } = await import("../../src/errors/HttpError"));
});

const status = (code: number) => (error: unknown) =>
    error instanceof HttpError && error.status === code;

function seed(requiredPlan = "free") {
    fake.seed("courses", "c", { published: true, requiredPlan, title: "Curso" });

    for (const [n, order] of [["l1", 1], ["l2", 2]] as const) {
        fake.seed("lessons", `c_${n}`, {
            published: true,
            courseId: "c",
            lessonId: n,
            order,
        });
        fake.seed("lessonContents", `c_${n}`, {
            intro: `intro ${n}`,
            theory: [{ title: `titulo ${n}`, text: `texto ${n}` }],
        });
    }

    fake.seed("progress", "A_c", { userId: "A", courseId: "c", enrolled: true, lessonsDone: 0 });
}

beforeEach(() => {
    fake.reset();
    seed();
});

describe("conhecimento do tutor", () => {
    it("entrega a teoria das lições já liberadas", async () => {
        const result = await getTutorKnowledge("A", "c");

        assert.equal(result.courseName, "Curso");
        assert.equal(result.chunks.length, 1);
        assert.equal(result.chunks[0].lessonId, "l1");
        assert.equal(result.chunks[0].text, "texto l1");
    });

    it("não entrega a teoria de lições ainda bloqueadas", async () => {
        const result = await getTutorKnowledge("A", "c");

        assert.equal(
            result.chunks.some((chunk) => chunk.lessonId === "l2"),
            false,
        );
    });

    it("libera a lição seguinte depois de concluir a anterior", async () => {
        fake.seed("progress", "A_c", { userId: "A", courseId: "c", enrolled: true, lessonsDone: 1 });

        const result = await getTutorKnowledge("A", "c");

        assert.equal(result.chunks.length, 2);
    });

    it("recusa quem não está matriculado no curso", async () => {
        await assert.rejects(getTutorKnowledge("B", "c"), status(403));
    });

    it("recusa curso Pro para o plano grátis", async () => {
        seed("pro");

        await assert.rejects(getTutorKnowledge("A", "c"), status(403));
    });

    it("responde 404 para curso inexistente", async () => {
        await assert.rejects(getTutorKnowledge("A", "nada"), status(404));
    });
});
