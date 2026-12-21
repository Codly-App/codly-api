// Testa as regras de XP: quanto vale a lição pelos acertos, o bônus da meta do dia
// e qual meta diária o aluno tem. Se uma regra mudar sem querer, estes testes falham.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { levelOf, levels } from "../src/config/levels";
import { calculateXp, dailyGoalOf } from "../src/services/xp.service";

const base = { baseXp: 10, dailyXpBefore: 0, dailyGoal: 50 };

describe("calculateXp: acertos", () => {
    it("paga 1,5x quando acerta tudo", () => {
        const result = calculateXp({ ...base, hits: 4, total: 4 });

        assert.equal(result.total, 15);
        assert.equal(result.accuracyXp, 5);
        assert.equal(result.perfect, true);
    });

    it("paga o valor inteiro a partir de 60% de acerto", () => {
        assert.equal(calculateXp({ ...base, hits: 3, total: 5 }).total, 10);
        assert.equal(calculateXp({ ...base, hits: 2, total: 3 }).total, 10);
    });

    it("paga metade abaixo de 60%", () => {
        const result = calculateXp({ ...base, hits: 1, total: 3 });

        assert.equal(result.total, 5);
        assert.equal(result.accuracyXp, -5);
        assert.equal(result.perfect, false);
    });

    it("paga só metade quando erra tudo", () => {
        assert.equal(calculateXp({ ...base, hits: 0, total: 4 }).total, 5);
    });

    it("paga o XP base quando o app não relata os acertos", () => {
        const result = calculateXp(base);

        assert.equal(result.total, 10);
        assert.equal(result.accuracyXp, 0);
        assert.equal(result.perfect, false);
    });

    it("arredonda o XP do desafio", () => {
        assert.equal(
            calculateXp({ ...base, baseXp: 25, hits: 3, total: 3 }).total,
            38,
        );
    });
});

describe("calculateXp: meta do dia", () => {
    it("dá +10 XP no momento em que a meta é batida", () => {
        const result = calculateXp({
            baseXp: 25,
            hits: 3,
            total: 3,
            dailyXpBefore: 20,
            dailyGoal: 50,
        });

        assert.equal(result.dailyGoalReached, true);
        assert.equal(result.dailyGoalBonus, 10);
        assert.equal(result.total, 48);
    });

    it("não dá o bônus de novo depois que a meta já foi batida", () => {
        const result = calculateXp({ ...base, dailyXpBefore: 60 });

        assert.equal(result.dailyGoalReached, false);
        assert.equal(result.dailyGoalBonus, 0);
    });

    it("não dá o bônus enquanto a meta não foi batida", () => {
        assert.equal(calculateXp({ ...base, dailyXpBefore: 10 }).dailyGoalBonus, 0);
    });

    it("conta o XP da lição para bater a meta, no limite exato", () => {
        const result = calculateXp({ ...base, dailyXpBefore: 40 });

        assert.equal(result.dailyGoalReached, true);
    });
});

describe("dailyGoalOf", () => {
    it("usa a meta escolhida quando ela é aceita", () => {
        for (const goal of levels.allowedDailyGoals) {
            const user = { settings: { preferences: { dailyGoalXp: goal } } };

            assert.equal(dailyGoalOf(user), goal);
        }
    });

    it("usa a meta padrão quando falta ou é inválida", () => {
        assert.equal(dailyGoalOf(undefined), levels.defaultDailyGoalXp);
        assert.equal(dailyGoalOf({}), levels.defaultDailyGoalXp);
        assert.equal(
            dailyGoalOf({ settings: { preferences: { dailyGoalXp: 77 } } }),
            levels.defaultDailyGoalXp,
        );
    });
});

describe("levelOf", () => {
    it("troca de nível a cada 500 XP", () => {
        assert.equal(levelOf(0), 1);
        assert.equal(levelOf(499), 1);
        assert.equal(levelOf(500), 2);
        assert.equal(levelOf(2000), 5);
    });
});
