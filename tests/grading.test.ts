// Testa a correção das respostas de cada tipo de exercício.
import assert from "node:assert/strict";
import { test } from "node:test";
import { installFakeDatabase } from "./helpers/fakeDatabase";

const fake = installFakeDatabase();

const exercises = [
    { kind: "choice", options: ["certa", "errada"] },
    { kind: "code", blanks: ["SELECT", "FROM"] },
    { kind: "order", items: ["a", "b"] },
    { kind: "match", pairs: [{ left: "1", right: "um" }, { left: "2", right: "dois" }] },
    { kind: "bug", bug: 2 },
    { kind: "script" },
];
const right = ["certa", ["SELECT", "FROM"], ["a", "b"], ["um", "dois"], 1, true];
const wrong = ["errada", ["FROM", "SELECT"], ["b", "a"], ["dois", "um"], 2, false];

test("conta os acertos com o conteúdo do banco", async () => {
    const { gradeLesson } = await import("../src/services/grading.service");

    fake.seed("lessonContents", "c_l", { exercises });

    assert.deepEqual(await gradeLesson("c", "l", right), { hits: 6, total: 6 });
    assert.deepEqual(await gradeLesson("c", "l", wrong), { hits: 0, total: 6 });
    await assert.rejects(gradeLesson("c", "l", ["certa"]), /todos os exercícios/);
});

test("o app não consegue mandar a contagem pronta", async () => {
    const { completeLessonBodySchema } = await import("../src/schemas/lessons.schema");

    assert.equal(completeLessonBodySchema.safeParse({ hits: 8, total: 8 }).success, false);
    assert.equal(completeLessonBodySchema.safeParse(undefined).success, false);
});
