// Testa as contas de data: início da semana, XP da semana e sequência de dias.
// Usa um relógio falso para o teste dar o mesmo resultado em qualquer dia.
import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import {
    currentStreak,
    currentWeeklyXp,
    nextStreak,
    weekKey,
} from "../src/services/day.service";

function fakeNow(iso: string) {
    mock.timers.enable({ apis: ["Date"], now: new Date(iso) });
}

afterEach(() => mock.timers.reset());

describe("weekKey", () => {
    it("devolve a segunda-feira da semana", () => {
        assert.equal(weekKey(new Date("2026-12-14T15:00:00Z")), "2026-12-14");
        assert.equal(weekKey(new Date("2026-12-17T15:00:00Z")), "2026-12-14");
        assert.equal(weekKey(new Date("2026-12-20T15:00:00Z")), "2026-12-14");
    });

    it("começa uma semana nova na segunda-feira", () => {
        assert.equal(weekKey(new Date("2026-12-21T15:00:00Z")), "2026-12-21");
    });

    it("usa o horário de Brasília na virada da semana", () => {
        assert.equal(weekKey(new Date("2026-12-21T02:00:00Z")), "2026-12-14");
        assert.equal(weekKey(new Date("2026-12-21T03:00:00Z")), "2026-12-21");
    });
});

describe("currentWeeklyXp", () => {
    it("conta o XP guardado quando é desta semana", () => {
        fakeNow("2026-12-17T15:00:00Z");

        assert.equal(
            currentWeeklyXp({ weeklyXp: 80, weeklyXpWeek: "2026-12-14" }),
            80,
        );
    });

    it("zera quando o XP guardado é de uma semana antiga", () => {
        fakeNow("2026-12-22T15:00:00Z");

        assert.equal(
            currentWeeklyXp({ weeklyXp: 80, weeklyXpWeek: "2026-12-14" }),
            0,
        );
    });

    it("devolve 0 sem dados", () => {
        assert.equal(currentWeeklyXp(undefined), 0);
    });
});

describe("sequência de dias", () => {
    it("começa em 1 no primeiro dia de estudo", () => {
        fakeNow("2026-12-17T15:00:00Z");

        assert.equal(nextStreak(undefined), 1);
    });

    it("sobe 1 quando estudou ontem", () => {
        fakeNow("2026-12-17T15:00:00Z");

        assert.equal(nextStreak({ streak: 4, lastStudyDate: "2026-12-16" }), 5);
    });

    it("não sobe quando já estudou hoje", () => {
        fakeNow("2026-12-17T15:00:00Z");

        assert.equal(nextStreak({ streak: 4, lastStudyDate: "2026-12-17" }), 4);
    });

    it("volta a 1 quando pulou um dia e não tem protetor", () => {
        fakeNow("2026-12-17T15:00:00Z");

        assert.equal(nextStreak({ streak: 9, lastStudyDate: "2026-12-15", streakFreezes: 0 }), 1);
    });

    it("mostra 0 quando a sequência já se perdeu", () => {
        fakeNow("2026-12-17T15:00:00Z");

        assert.equal(currentStreak({ streak: 9, lastStudyDate: "2026-12-14" }), 0);
        assert.equal(currentStreak({ streak: 9, lastStudyDate: "2026-12-16" }), 9);
        assert.equal(currentStreak({ streak: 9, lastStudyDate: "2026-12-17" }), 9);
    });
});
