// Garante que o que é gravado numa transação, mesmo sem "await", está salvo quando ela termina.
import assert from "node:assert/strict";
import { test } from "node:test";
import { installFakeDatabase } from "../helpers/fakeDatabase";

const fake = installFakeDatabase();

test("todas as gravações da transação são salvas, em ordem", async () => {
    const { db } = await import("../../src/config/database");
    const ref = db.collection("stats").doc("a");

    await db.runTransaction(async (tx) => {
        tx.set(ref, { xp: 1, nome: "Ana" });
        tx.update(ref, { xp: 2 });
        tx.set(db.collection("history").doc("h"), { ok: true });
    });

    assert.deepEqual(fake.read("stats", "a"), { xp: 2, nome: "Ana" });
    assert.deepEqual(fake.read("history", "h"), { ok: true });
});

test("adicionar um curso fica salvo na conta", async () => {
    const { setEnrollment } = await import("../../src/services/courses.service");

    fake.seed("courses", "sql-basico", { published: true, requiredPlan: "free" });
    await setEnrollment("u1", "sql-basico", true);

    assert.equal(fake.read("progress", "u1_sql-basico")?.enrolled, true);
});

test("a busca de pessoas ignora maiúsculas e acentos", async () => {
    const { searchUsers } = await import("../../src/services/usersSearch.service");

    fake.seed("users", "u9", { nome: "Maria Souza" });

    fake.seed("users", "u8", { nome: "João Conceição" });

    for (const term of ["joao", "JOÃO", "joao concei"]) {
        const found = await searchUsers(term, "u1");

        assert.deepEqual(found.map((user) => user.uid), ["u8"], term);
    }

    for (const term of ["maria", "MARIA", "María so"]) {
        const found = await searchUsers(term, "u1");

        assert.deepEqual(found.map((user) => user.uid), ["u9"], term);
    }
});
