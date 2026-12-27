// Prova que o certificado só sai para quem concluiu, uma vez, e que o código não expõe o aluno.
import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import { installFakeFirestore } from "../helpers/fakeFirestore";

const fake = installFakeFirestore();
let service: typeof import("../../src/services/certificates.service");

before(async () => {
    service = await import("../../src/services/certificates.service");
});

beforeEach(() => {
    fake.reset();
    fake.seed("courses", "c", { title: "SQL", lessonsTotal: 2 });
    fake.seed("courses", "sql-basico", { title: "SQL", lessonsTotal: 1 });
    fake.seed("progress", "A_sql-basico", { userId: "A", courseId: "sql-basico", lessonsDone: 1 });
    fake.seed("users", "A", { name: "Ana Lima", email: "a@x.com" });
    fake.seed("progress", "A_c", { userId: "A", courseId: "c", lessonsDone: 2 });
    fake.seed("progress", "B_c", { userId: "B", courseId: "c", lessonsDone: 1 });
});

describe("certificados", () => {
    it("emite uma vez só para quem concluiu e permite conferir pelo código", async () => {
        const first = await service.issueCertificate("A", "c");
        const again = await service.issueCertificate("A", "c");

        assert.equal(first.code, again.code);
        assert.equal(first.code.length, 12);

        const found = await service.findCertificate(first.code);

        assert.equal(found.userName, "Ana Lima");
        assert.equal("userId" in found || "email" in found, false);
    });

    it("leva a carga horária do curso", async () => {
        assert.equal((await service.issueCertificate("A", "sql-basico")).hours, 6);
    });

    it("recusa quem não terminou o curso", async () => {
        await assert.rejects(service.issueCertificate("B", "c"));
    });

    it("não acha código que não existe", async () => {
        await assert.rejects(service.findCertificate("aaaaaaaaaaaa"));
    });
});
