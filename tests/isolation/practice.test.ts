// Prova as regras novas: protetor de sequência, erros para revisar, duplas e projetos guiados.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let day: typeof import("../../src/services/day.service");
let mistakes: typeof import("../../src/services/mistakes.service");
let duos: typeof import("../../src/services/duos.service");
let projects: typeof import("../../src/services/projects.service");

before(async () => {
    day = await import("../../src/services/day.service");
    mistakes = await import("../../src/services/mistakes.service");
    duos = await import("../../src/services/duos.service");
    projects = await import("../../src/services/projects.service");
});

beforeEach(() => fake.reset());

const daysAgo = (n: number) => day.dayKey(new Date(Date.now() - n * 24 * 60 * 60 * 1000));

describe("protetor de sequência", () => {
    it("um dia perdido é coberto e gasta o protetor", () => {
        const stats = { streak: 5, lastStudyDate: daysAgo(2), streakFreezes: 1 };

        assert.equal(day.currentStreak(stats), 5);
        assert.equal(day.nextStreak(stats), 6);
        assert.equal(day.nextFreezes(stats), 0);
    });

    it("sem protetor suficiente a sequência recomeça", () => {
        const stats = { streak: 5, lastStudyDate: daysAgo(3), streakFreezes: 1 };

        assert.equal(day.currentStreak(stats), 0);
        assert.equal(day.nextStreak(stats), 1);
        assert.equal(day.nextFreezes(stats), 1);
    });

    it("ganha um protetor a cada 7 dias, até o máximo", () => {
        const stats = { streak: 6, lastStudyDate: daysAgo(1), streakFreezes: 1 };

        assert.equal(day.nextFreezes(stats), 2);
        assert.equal(day.nextFreezes({ ...stats, streak: 13, streakFreezes: 2 }), 2);
    });
});

describe("erros para revisar", () => {
    it("junta os erros, apaga os acertados e não mistura alunos", async () => {
        await mistakes.addMistakes("A", "c", "l", [2, 0]);
        await mistakes.addMistakes("A", "c", "l", [2, 1]);
        await mistakes.resolveMistakes("B", "c", "l", [0]);

        assert.deepEqual((await mistakes.listMistakes("A"))[0]?.indices, [0, 1, 2]);
        assert.equal((await mistakes.listMistakes("B")).length, 0);

        await mistakes.resolveMistakes("A", "c", "l", [0, 1, 2]);
        assert.equal((await mistakes.listMistakes("A")).length, 0);
    });
});

describe("duplas", () => {
    beforeEach(() => {
        fake.seed("users", "A", { name: "Ana" });
        fake.seed("users", "B", { name: "Bia" });
        fake.seed("friendships", "A_B", { userId: "A", friendId: "B", status: "accepted" });
    });

    it("a sequência só conta quando os dois estudam no dia", async () => {
        await duos.recordDuoStudy("A", 10);
        assert.equal((await duos.listDuos("A"))[0]?.streak, 0);

        await duos.recordDuoStudy("B", 10);
        await duos.recordDuoStudy("B", 10);
        assert.equal((await duos.listDuos("A"))[0]?.streak, 1);
    });

    it("o prêmio da missão é dado aos dois uma única vez", async () => {
        for (let i = 0; i < 40; i++) await duos.recordDuoStudy(i % 2 ? "A" : "B", 20);

        assert.equal((await duos.listDuos("A"))[0]?.quest.completed, true);
        assert.equal(fake.read("stats", "A")?.xp, 50);
        assert.equal(fake.read("stats", "B")?.xp, 50);
    });

    it("quem não é amigo não aparece", async () => {
        assert.equal((await duos.listDuos("C")).length, 0);
    });
});

describe("projetos guiados", () => {
    beforeEach(() => {
        fake.seed("progress", "A_sql-basico", { enrolled: true });
    });

    it("segue a ordem das etapas e paga o XP só uma vez", async () => {
        await assert.rejects(projects.saveProjectStep("A", "sql-relatorio", 2));

        for (const step of [1, 2, 3]) await projects.saveProjectStep("A", "sql-relatorio", step);

        assert.equal((await projects.saveProjectStep("A", "sql-relatorio", 4)).xpEarned, 100);
        assert.equal((await projects.saveProjectStep("A", "sql-relatorio", 4)).xpEarned, 0);
        assert.equal(fake.read("stats", "A")?.xp, 100);
    });

    it("exige o curso ativo do próprio aluno", async () => {
        await assert.rejects(projects.saveProjectStep("B", "sql-relatorio", 1));
    });
});
