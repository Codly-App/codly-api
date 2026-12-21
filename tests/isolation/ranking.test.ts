// Prova que o ranking mostra só quem deve aparecer: amigos no ranking de amigos,
// ninguém que desligou o ranking (menos o próprio aluno) e o XP certo de cada período.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let getRanking: typeof import("../../src/services/ranking.service").getRanking;
let weekKey: typeof import("../../src/services/day.service").weekKey;

before(async () => {
    ({ getRanking } = await import("../../src/services/ranking.service"));
    ({ weekKey } = await import("../../src/services/day.service"));
});

function user(id: string, xp: number, privacy: Record<string, boolean> = {}, stats: object = {}) {
    fake.seed("users", id, { name: `Aluno ${id}`, settings: { privacy } });
    fake.seed("stats", id, { xp, ...stats });
}

function friends(from: string, to: string) {
    fake.seed("friendships", `${from}_${to}`, { userId: from, friendId: to, status: "accepted" });
}

const uids = (ranking: { entries: { uid: string }[] }) => ranking.entries.map((entry) => entry.uid);

beforeEach(() => {
    fake.reset();
    user("A", 50);
    user("B", 200);
    user("C", 999);
    user("D", 500, { showInRanking: false });
    friends("A", "B");
    friends("A", "D");
});

describe("ranking de amigos", () => {
    it("traz só o aluno e os amigos que aparecem, do maior XP para o menor", async () => {
        const ranking = await getRanking("A", "friends", "total");

        assert.deepEqual(uids(ranking), ["B", "A"]);
        assert.equal(ranking.me?.rank, 2);
    });

    it("um estranho não aparece no ranking de quem não é amigo dele", async () => {
        const ranking = await getRanking("C", "friends", "total");

        assert.deepEqual(uids(ranking), ["C"]);
    });

    it("o aluno sempre se vê, mesmo com o ranking desligado", async () => {
        user("A", 50, { showInRanking: false });

        assert.ok(uids(await getRanking("A", "friends", "total")).includes("A"));
    });
});

describe("ranking geral", () => {
    it("ordena todos por XP e deixa de fora quem desligou", async () => {
        const ranking = await getRanking("A", "all", "total");

        assert.deepEqual(uids(ranking), ["C", "B", "A"]);
    });

    it("não vaza e-mail nem campos internos", async () => {
        fake.seed("users", "B", { name: "Aluno B", email: "b@exemplo.com", settings: {} });

        const entry = (await getRanking("A", "all", "total")).entries.find((item) => item.uid === "B");

        assert.equal(entry && "email" in entry, false);
    });
});

describe("ranking da semana", () => {
    it("usa o XP desta semana e ignora o de semanas antigas", async () => {
        user("A", 50, {}, { weeklyXp: 30, weeklyXpWeek: weekKey() });
        user("B", 200, {}, { weeklyXp: 90, weeklyXpWeek: "2020-01-06" });

        const ranking = await getRanking("A", "friends", "week");

        assert.deepEqual(uids(ranking), ["A", "B"]);
        assert.equal(ranking.entries[0].xp, 30);
        assert.equal(ranking.entries[1].xp, 0);
        assert.equal(ranking.entries[1].totalXp, 200);
    });
});
