// Prova duas coisas das notificações: um aluno não remove o aparelho de outro,
// e nada é enviado quando a opção está desligada ou quando não há aparelho cadastrado.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it, mock } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let tokens: typeof import("../../src/services/pushTokens.service");
let push: typeof import("../../src/services/push.service");

before(async () => {
    tokens = await import("../../src/services/pushTokens.service");
    push = await import("../../src/services/push.service");
});

const TOKEN = "t".repeat(30);

beforeEach(() => fake.reset());

describe("notificações", () => {
    it("guarda o aparelho do aluno e lista só os dele", async () => {
        await tokens.savePushToken("A", TOKEN, "android");

        assert.deepEqual(await tokens.listPushTokens("A"), [TOKEN]);
        assert.deepEqual(await tokens.listPushTokens("B"), []);
    });

    it("um aluno não remove o aparelho de outro", async () => {
        await tokens.savePushToken("A", TOKEN, "ios");
        await tokens.removePushToken("B", TOKEN);

        assert.deepEqual(await tokens.listPushTokens("A"), [TOKEN]);

        await tokens.removePushToken("A", TOKEN);

        assert.deepEqual(await tokens.listPushTokens("A"), []);
    });

    it("apagar a conta apaga os aparelhos", async () => {
        await tokens.savePushToken("A", TOKEN, "ios");
        await tokens.deletePushTokens("A");

        assert.deepEqual(await tokens.listPushTokens("A"), []);
    });

    it("não envia nada com a opção desligada nem sem aparelho", async () => {
        fake.seed("users", "A", { settings: { notifications: { friendActivity: false } } });
        await tokens.savePushToken("A", TOKEN, "android");

        const errors = mock.method(console, "error", () => undefined);

        await push.notifyUser("A", "friendActivity", { title: "t", body: "b" });
        await push.notifyUser("Z", "achievements", { title: "t", body: "b" });

        errors.mock.restore();

        assert.equal(errors.mock.callCount(), 0);
    });
});
