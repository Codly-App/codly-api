// Prova que o primeiro acesso fica salvo na conta: depois de concluir o onboarding a configuração
// volta como concluída, só para aquele aluno, e uma nova gravação não apaga o que já estava salvo.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let settings: typeof import("../../src/services/settings.service");
let schema: typeof import("../../src/schemas/settings.schema");

before(async () => {
    settings = await import("../../src/services/settings.service");
    schema = await import("../../src/schemas/settings.schema");
});

const FINISH = {
    onboarding: { completed: true, goal: "career", experience: "none" },
    preferences: { dailyGoalXp: 50 },
};

beforeEach(() => {
    fake.reset();
    fake.seed("users", "A", { name: "Ana" });
    fake.seed("users", "B", { name: "Bia" });
});

describe("primeiro acesso salvo na conta", () => {
    it("começa como não concluído", async () => {
        assert.equal((await settings.getSettings("A")).onboarding.completed, false);
    });

    it("a resposta do app é aceita e fica salva como concluída", async () => {
        const patch = schema.updateSettingsSchema.parse(FINISH);

        await settings.updateSettings("A", patch);

        const saved = await settings.getSettings("A");

        assert.equal(saved.onboarding.completed, true);
        assert.equal(saved.onboarding.goal, "career");
        assert.equal(saved.preferences.dailyGoalXp, 50);
    });

    it("não conclui o primeiro acesso de outro aluno", async () => {
        await settings.updateSettings("A", schema.updateSettingsSchema.parse(FINISH));

        assert.equal((await settings.getSettings("B")).onboarding.completed, false);
    });

    it("gravar outra opção depois não desfaz o primeiro acesso", async () => {
        await settings.updateSettings("A", schema.updateSettingsSchema.parse(FINISH));
        await settings.updateSettings("A", { notifications: { dailyReminder: false } });

        const saved = await settings.getSettings("A");

        assert.equal(saved.onboarding.completed, true);
        assert.equal(saved.notifications.dailyReminder, false);
    });
});
