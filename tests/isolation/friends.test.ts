// Prova que as amizades respeitam quem é quem: ninguém aceita pedido dos outros,
// ninguém desfaz amizade alheia e a privacidade de cada pessoa é respeitada.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { Timestamp } from "../../src/database/values";
import { installFakeDatabase } from "../helpers/fakeDatabase";

const fake = installFakeDatabase();
let friendships: typeof import("../../src/services/friendships.service");
let listFriends: typeof import("../../src/services/friends.service").listFriends;
let HttpError: typeof import("../../src/errors/HttpError").HttpError;

before(async () => {
    friendships = await import("../../src/services/friendships.service");
    ({ listFriends } = await import("../../src/services/friends.service"));
    ({ HttpError } = await import("../../src/errors/HttpError"));
});

const status = (code: number) => (error: unknown) =>
    error instanceof HttpError && error.status === code;

function user(id: string, privacy: Record<string, boolean> = {}) {
    fake.seed("users", id, { name: `Aluno ${id}`, settings: { privacy } });
    fake.seed("stats", id, { xp: 100, streak: 4, lastStudyDate: "2099-01-01" });
}

beforeEach(() => {
    fake.reset();
    for (const id of ["A", "B", "C"]) user(id);
});

describe("pedidos de amizade", () => {
    it("só quem enviou e quem recebeu enxergam o pedido", async () => {
        await friendships.sendRequest("A", "B");

        assert.deepEqual((await friendships.getLinks("A")).sent, ["B"]);
        assert.deepEqual((await friendships.getLinks("B")).received, ["A"]);
        assert.deepEqual(await friendships.getLinks("C"), { friends: [], sent: [], received: [] });
    });

    it("um terceiro não consegue aceitar o pedido dos outros", async () => {
        await friendships.sendRequest("A", "B");

        await assert.rejects(friendships.respondToRequest("C", "A", true), status(404));

        assert.equal(fake.read("friendships", "A_B")?.status, "pending");
    });

    it("ao aceitar, os dois viram amigos e ganham a conquista, e o terceiro não", async () => {
        await friendships.sendRequest("A", "B");
        await friendships.respondToRequest("B", "A", true);

        assert.deepEqual((await friendships.getLinks("A")).friends, ["B"]);
        assert.deepEqual((await friendships.getLinks("B")).friends, ["A"]);
        assert.ok((fake.read("stats", "A")?.achievements as string[]).includes("first-friend"));
        assert.ok((fake.read("stats", "B")?.achievements as string[]).includes("first-friend"));
        assert.equal(fake.read("stats", "C")?.achievements, undefined);
    });

    it("quando os dois se pedem, a amizade é aceita na hora", async () => {
        await friendships.sendRequest("A", "B");
        await friendships.sendRequest("B", "A");

        assert.deepEqual((await friendships.getLinks("A")).friends, ["B"]);
    });

    it("não deixa adicionar a si mesmo nem repetir o pedido", async () => {
        await assert.rejects(friendships.sendRequest("A", "A"), status(400));

        await friendships.sendRequest("A", "B");
        await assert.rejects(friendships.sendRequest("A", "B"), status(409));
    });

    it("respeita quem não quer receber pedidos", async () => {
        user("D", { allowFriendRequests: false });

        await assert.rejects(friendships.sendRequest("A", "D"), status(403));

        assert.equal(fake.read("friendships", "A_D"), undefined);
    });
});

describe("desfazer amizade", () => {
    it("um terceiro não desfaz a amizade dos outros", async () => {
        await friendships.sendRequest("A", "B");
        await friendships.respondToRequest("B", "A", true);

        await friendships.removeLink("C", "A");
        await friendships.removeLink("C", "B");

        assert.deepEqual((await friendships.getLinks("A")).friends, ["B"]);
    });

    it("quem faz parte consegue desfazer", async () => {
        await friendships.sendRequest("A", "B");
        await friendships.respondToRequest("B", "A", true);

        await friendships.removeLink("B", "A");

        assert.deepEqual((await friendships.getLinks("A")).friends, []);
    });
});

describe("lista de amigos e privacidade", () => {
    it("mostra só os amigos de quem pediu", async () => {
        await friendships.sendRequest("A", "B");
        await friendships.respondToRequest("B", "A", true);

        const mine = await listFriends("A");
        const stranger = await listFriends("C");

        assert.deepEqual(mine.friends.map((friend) => friend.uid), ["B"]);
        assert.deepEqual(stranger.friends, []);
    });

    it("esconde o que o amigo escondeu e não vaza e-mail", async () => {
        user("B", { showStreak: false, showOnlineStatus: false, showLastSeen: false });
        fake.seed("users", "B", {
            name: "Aluno B",
            email: "b@exemplo.com",
            lastActiveAt: Timestamp.fromMillis(Date.now()),
            settings: {
                privacy: { showStreak: false, showOnlineStatus: false, showLastSeen: false },
            },
        });
        await friendships.sendRequest("A", "B");
        await friendships.respondToRequest("B", "A", true);

        const [friend] = (await listFriends("A")).friends;

        assert.equal(friend.streak, null);
        assert.equal(friend.online, null);
        assert.equal(friend.lastSeenAt, null);
        assert.equal("email" in friend, false);
    });

    it("mostra quando o amigo foi visto por último, só se ele deixar", async () => {
        const now = Date.now();

        fake.seed("users", "B", { name: "Aluno B", lastActiveAt: Timestamp.fromMillis(now) });
        await friendships.sendRequest("A", "B");
        await friendships.respondToRequest("B", "A", true);

        const [friend] = (await listFriends("A")).friends;

        assert.equal(friend.lastSeenAt, new Date(now).toISOString());
    });
});
