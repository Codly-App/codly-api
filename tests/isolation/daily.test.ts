// Prova a revisão espaçada e o desafio diário, sem um aluno mexer no que é de outro.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let reviews: typeof import("../../src/services/reviews.service");
let daily: typeof import("../../src/services/daily.service");
let today: string;

before(async () => {
    reviews = await import("../../src/services/reviews.service");
    daily = await import("../../src/services/daily.service");
    today = (await import("../../src/services/day.service")).todayKey();
});

beforeEach(() => {
    fake.reset();
    fake.seed("users", "A", { name: "Ana" });
    fake.seed("users", "B", { name: "Bia", settings: { privacy: { showInRanking: false } } });
    fake.seed("progress", "A_c", { userId: "A", courseId: "c", lessonsDone: 1, enrolled: true });
    fake.seed("lessons", "c_x-1", { courseId: "c", lessonId: "x-1", order: 1 });
    fake.seed("lessons", "c_x-2", { courseId: "c", lessonId: "x-2", order: 2 });
});

describe("revisão espaçada", () => {
    it("traz só a lição concluída e a adia depois do acerto", async () => {
        assert.deepEqual(await reviews.listDueReviews("A"), [{ courseId: "c", lessonId: "x-1" }]);
        await reviews.saveReview("A", "c", "x-1", true);
        assert.deepEqual(await reviews.listDueReviews("A"), []);
        assert.deepEqual(await reviews.listDueReviews("B"), []);
    });

    it("recusa lição que o aluno não concluiu", async () => {
        await assert.rejects(reviews.saveReview("A", "c", "x-2", true));
        await assert.rejects(reviews.saveReview("B", "c", "x-1", true));
    });
});

describe("desafio diário", () => {
    it("paga o XP uma vez e esconde quem saiu do ranking", async () => {
        const index = daily.challengeIndex(today);

        assert.equal((await daily.solveDaily("A", index, 2)).xpEarned, 30);
        assert.equal((await daily.solveDaily("A", index, 1)).xpEarned, 0);
        await daily.solveDaily("B", index, 1);

        const seen = await daily.getDaily("A");

        assert.deepEqual(seen.ranking.map((entry) => entry.name), ["Ana"]);
        assert.equal((await daily.getDaily("B")).me?.rank, 1);
    });

    it("recusa o desafio de outro dia", async () => {
        await assert.rejects(daily.solveDaily("A", (daily.challengeIndex(today) + 1) % 30, 1));
    });
});
