// Testa o limite de 3 cursos em andamento: concluído não ocupa vaga.
import assert from "node:assert/strict";
import { test } from "node:test";
import { installFakeDatabase } from "./helpers/fakeDatabase";

const fake = installFakeDatabase();

test("o quarto curso só abre depois que um deles é concluído", async () => {
    const { listCourses, setEnrollment } = await import("../src/services/courses.service");

    for (const [index, id] of ["a", "b", "c", "d"].entries()) {
        fake.seed("courses", id, { published: true, lessonsTotal: 2, requiredPlan: "free", order: index });
    }
    for (const id of ["a", "b", "c"]) await setEnrollment("u", id, true);

    await assert.rejects(setEnrollment("u", "d", true), /até 3 cursos/);
    assert.equal((await listCourses("u"))[3]?.lockReason, "limit");

    fake.seed("progress", "u_a", { userId: "u", courseId: "a", enrolled: true, lessonsDone: 2 });
    assert.equal((await listCourses("u"))[3]?.lockReason, null);
    await setEnrollment("u", "d", true);
    assert.equal(fake.read("progress", "u_d")?.enrolled, true);
});
