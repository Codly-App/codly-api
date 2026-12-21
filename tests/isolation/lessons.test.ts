// Prova que concluir uma lição só mexe nos dados de quem concluiu.
// Também confere as barreiras: curso não ativo, lição pulada, curso Pro e repetição.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let completeLesson: typeof import("../../src/services/lessons.service").completeLesson;
let HttpError: typeof import("../../src/errors/HttpError").HttpError;

before(async () => {
    ({ completeLesson } = await import("../../src/services/lessons.service"));
    ({ HttpError } = await import("../../src/errors/HttpError"));
});

const COURSE = "sql-basico";

function seedCourse(requiredPlan = "free") {
    fake.seed("courses", COURSE, { published: true, requiredPlan, lessonsTotal: 2 });
    fake.seed("lessons", `${COURSE}_a-1`, { published: true, order: 1, xp: 10 });
    fake.seed("lessons", `${COURSE}_a-2`, { published: true, order: 2, xp: 25 });
}

function enroll(userId: string) {
    fake.seed("users", userId, {});
    fake.seed("progress", `${userId}_${COURSE}`, {
        userId,
        courseId: COURSE,
        enrolled: true,
        lessonsDone: 0,
    });
}

const forbidden = (status: number) => (error: unknown) =>
    error instanceof HttpError && error.status === status;

beforeEach(() => {
    fake.reset();
    seedCourse();
    enroll("A");
    enroll("B");
    fake.seed("stats", "B", { xp: 100 });
});

describe("concluir lição: isolamento entre alunos", () => {
    it("só altera o progresso e o XP de quem concluiu", async () => {
        await completeLesson("A", COURSE, "a-1");

        assert.equal(fake.read("stats", "A")?.xp, 10);
        assert.equal(fake.read("progress", `A_${COURSE}`)?.lessonsDone, 1);
        assert.equal(fake.read("stats", "B")?.xp, 100);
        assert.equal(fake.read("progress", `B_${COURSE}`)?.lessonsDone, 0);
    });

    it("dois alunos na mesma lição ganham cada um o seu", async () => {
        await completeLesson("A", COURSE, "a-1");
        await completeLesson("B", COURSE, "a-1");

        assert.equal(fake.read("stats", "A")?.xp, 10);
        assert.equal(fake.read("stats", "B")?.xp, 110);
    });

    it("quem não tem o curso ativo não conclui nem grava nada", async () => {
        fake.seed("users", "C", {});

        await assert.rejects(completeLesson("C", COURSE, "a-1"), forbidden(403));

        assert.equal(fake.read("stats", "C"), undefined);
        assert.equal(fake.read("progress", `C_${COURSE}`), undefined);
    });

    it("o curso ativo de um aluno não vale para outro", async () => {
        fake.seed("users", "C", {});
        fake.seed("progress", `C_${COURSE}`, { userId: "C", courseId: COURSE, enrolled: false });

        await assert.rejects(completeLesson("C", COURSE, "a-1"), forbidden(403));
    });
});

describe("concluir lição: regras", () => {
    it("não deixa pular lição", async () => {
        await assert.rejects(completeLesson("A", COURSE, "a-2"), forbidden(403));

        assert.equal(fake.read("stats", "A"), undefined);
    });

    it("repetir a lição não paga XP de novo", async () => {
        await completeLesson("A", COURSE, "a-1");
        const again = await completeLesson("A", COURSE, "a-1");

        assert.equal(again.alreadyDone, true);
        assert.equal(again.xpEarned, 0);
        assert.equal(fake.read("stats", "A")?.xp, 10);
    });

    it("recusa curso Pro para quem está no plano grátis, sem gravar nada", async () => {
        seedCourse("pro");

        await assert.rejects(completeLesson("A", COURSE, "a-1"), forbidden(403));

        assert.equal(fake.read("stats", "A"), undefined);
    });

    it("recusa lição que não existe", async () => {
        await assert.rejects(completeLesson("A", COURSE, "nao-existe"), forbidden(404));
    });

    it("paga o bônus de lição perfeita e grava o XP da semana e as conquistas", async () => {
        const result = await completeLesson("A", COURSE, "a-1", { hits: 2, total: 2 });
        const stats = fake.read("stats", "A");

        assert.equal(result.xpEarned, 15);
        assert.equal(stats?.xp, 15);
        assert.equal(stats?.weeklyXp, 15);
        assert.ok((stats?.achievements as string[]).includes("perfect-lesson"));
        assert.ok((stats?.achievements as string[]).includes("first-lesson"));
    });

    it("dá curso concluído na última lição", async () => {
        await completeLesson("A", COURSE, "a-1");
        const result = await completeLesson("A", COURSE, "a-2");

        assert.ok(result.newAchievements.some((item) => item.id === "course-complete"));
    });
});
