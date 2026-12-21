// Testa quando cada conquista é ganha e garante que ninguém ganha a mesma duas vezes.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { newAchievements, listAchievements } from "../src/services/achievements.service";

const none = {
    unlocked: [],
    xp: 0,
    totalLessons: 0,
    streak: 0,
    courseFinished: false,
    perfect: false,
    level: 1,
};

const idsOf = (progress: Parameters<typeof newAchievements>[0]) =>
    newAchievements(progress).map((item) => item.id);

describe("newAchievements", () => {
    it("não dá nada para quem não fez nada", () => {
        assert.deepEqual(idsOf(none), []);
    });

    it("dá a primeira lição", () => {
        assert.deepEqual(idsOf({ ...none, totalLessons: 1 }), ["first-lesson"]);
    });

    it("dá lição perfeita só quando a lição foi perfeita", () => {
        assert.ok(idsOf({ ...none, perfect: true }).includes("perfect-lesson"));
        assert.ok(!idsOf(none).includes("perfect-lesson"));
    });

    it("dá as de sequência nos limites de 7 e 30 dias", () => {
        assert.ok(!idsOf({ ...none, streak: 6 }).includes("streak-7"));
        assert.ok(idsOf({ ...none, streak: 7 }).includes("streak-7"));
        assert.ok(!idsOf({ ...none, streak: 29 }).includes("streak-30"));
        assert.ok(idsOf({ ...none, streak: 30 }).includes("streak-30"));
    });

    it("dá as de XP e de nível nos limites", () => {
        assert.ok(!idsOf({ ...none, xp: 999 }).includes("xp-1000"));
        assert.ok(idsOf({ ...none, xp: 1000 }).includes("xp-1000"));
        assert.ok(!idsOf({ ...none, level: 4 }).includes("level-5"));
        assert.ok(idsOf({ ...none, level: 5 }).includes("level-5"));
    });

    it("dá curso concluído quando o curso termina", () => {
        assert.ok(idsOf({ ...none, courseFinished: true }).includes("course-complete"));
    });

    it("nunca dá a do primeiro amigo por lição", () => {
        const all = { ...none, totalLessons: 9, streak: 99, xp: 9999, level: 9, perfect: true, courseFinished: true };

        assert.ok(!idsOf(all).includes("first-friend"));
    });

    it("não repete as que o aluno já tem", () => {
        const result = idsOf({ ...none, totalLessons: 1, unlocked: ["first-lesson"] });

        assert.deepEqual(result, []);
    });
});

describe("listAchievements", () => {
    it("marca quais o aluno já tem", () => {
        const list = listAchievements(["first-friend"]);
        const friend = list.find((item) => item.id === "first-friend");

        assert.equal(friend?.unlocked, true);
        assert.equal(list.filter((item) => item.unlocked).length, 1);
    });

    it("tem 8 conquistas, todas com título e descrição", () => {
        const list = listAchievements([]);

        assert.equal(list.length, 8);
        assert.ok(list.every((item) => item.title && item.description));
    });
});
