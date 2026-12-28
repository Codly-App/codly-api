// Testa o que é aceito do nome e da foto que chegam pelo login.
import assert from "node:assert/strict";
import { test } from "node:test";
import { safeName, safePicture } from "../src/services/loginProfile";

const STORAGE = "https://projeto.supabase.co";

test("corta nomes enormes", () => {
    assert.equal(safeName(`  ${"a".repeat(500)}  `)?.length, 50);
    assert.equal(safeName(42), undefined);
});

test("só aceita foto do Google ou do nosso armazenamento", () => {
    const google = "https://lh3.googleusercontent.com/a/foto";

    assert.equal(safePicture(google, STORAGE), google);
    assert.equal(safePicture(`${STORAGE}/x.png`, STORAGE), `${STORAGE}/x.png`);
    for (const bad of ["https://rastreador.example/p.png", "http://lh3.googleusercontent.com/a", "javascript:alert(1)", "x"]) {
        assert.equal(safePicture(bad, STORAGE), undefined, bad);
    }
});
