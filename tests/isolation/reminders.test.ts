// Prova que o lembrete diário só procura aparelhos da web e que a rota exige a senha certa.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let tokens: typeof import("../../src/services/pushTokens.service");
let isCronCall: typeof import("../../src/routes/cron").isCronCall;

before(async () => {
    tokens = await import("../../src/services/pushTokens.service");
    ({ isCronCall } = await import("../../src/routes/cron"));
});

beforeEach(() => fake.reset());

describe("lembrete diário", () => {
    it("considera só os aparelhos da web, sem repetir o aluno", async () => {
        await tokens.savePushToken("A", "web-1".padEnd(30, "x"), "web");
        await tokens.savePushToken("A", "web-2".padEnd(30, "x"), "web");
        await tokens.savePushToken("B", "cel-1".padEnd(30, "x"), "android");

        assert.deepEqual(await tokens.listUsersWithWebPush(), ["A"]);
        assert.equal((await tokens.listPushTokens("B", "web")).length, 0);
    });

    it("a rota agendada recusa quem não tem a senha", () => {
        assert.equal(isCronCall("Bearer certa", "certa"), true);
        assert.equal(isCronCall("Bearer errada", "certa"), false);
        assert.equal(isCronCall(undefined, "certa"), false);
        assert.equal(isCronCall("Bearer ", undefined), false);
    });
});
