// Testa as operações do banco: juntar, somar, listas, datas e buscas.
import assert from "node:assert/strict";
import { test } from "node:test";
import { decode, encode, FieldValue, merge, Timestamp } from "../src/database/values";

test("merge profundo junta mapas e o simples troca", () => {
    const base = { settings: { a: 1, b: 2 } };
    const patch = { settings: { b: 3 } };

    assert.deepEqual(merge(base, patch, true), { settings: { a: 1, b: 3 } });
    assert.deepEqual(merge(base, patch), { settings: { b: 3 } });
});

test("soma, junta lista sem repetir e marca a hora", () => {
    const result = merge(
        { xp: 10, achievements: ["a"] },
        {
            xp: FieldValue.increment(5),
            achievements: FieldValue.arrayUnion("a", "b"),
            at: FieldValue.serverTimestamp(),
        },
    );

    assert.equal(result.xp, 15);
    assert.deepEqual(result.achievements, ["a", "b"]);
    assert.ok(result.at instanceof Timestamp);
});

test("datas sobrevivem à ida e volta pelo JSON", () => {
    const stored = JSON.parse(JSON.stringify(encode({ at: Timestamp.fromMillis(1000) })));

    assert.equal((decode(stored) as { at: Timestamp }).at.toMillis(), 1000);
});
