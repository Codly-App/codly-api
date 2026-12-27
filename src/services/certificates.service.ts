// Certificados de conclusão: só sai para quem terminou todas as lições do curso.
// Cada um tem um código difícil de adivinhar, que qualquer pessoa usa para conferir se é verdadeiro.
import { createHash, randomBytes } from "node:crypto";
import { FieldValue, type Timestamp } from "firebase-admin/firestore";
import { collections } from "../config/collections";
import { db } from "../config/firebase";
import { workloadHours } from "../config/workload";
import { HttpError } from "../errors/HttpError";
import { toPublicUser } from "./publicUser.service";

const certificates = () => db.collection(collections.certificates);

// Um documento por aluno e curso, para nunca emitir dois.
const keyOf = (userId: string, courseId: string) =>
    createHash("sha256").update(`${userId}:${courseId}`).digest("hex");

function toCertificate(data: Record<string, unknown>) {
    return {
        code: String(data.code),
        courseId: String(data.courseId),
        courseTitle: String(data.courseTitle),
        userName: String(data.userName),
        lessons: Number(data.lessons),
        hours: Number(data.hours ?? workloadHours[String(data.courseId)] ?? 0),
        issuedAt: (data.issuedAt as Timestamp).toDate().toISOString(),
    };
}

export async function listCertificates(userId: string) {
    const [progress, issued] = await Promise.all([
        db.collection(collections.progress).where("userId", "==", userId).get(),
        certificates().where("userId", "==", userId).get(),
    ]);
    const byCourse = new Map(issued.docs.map((doc) => [doc.data().courseId, doc.data()]));
    const list = await Promise.all(
        progress.docs.map(async (doc) => {
            const { courseId, lessonsDone } = doc.data();
            const course = (await db.collection(collections.courses).doc(courseId).get()).data();
            const total = Number(course?.lessonsTotal ?? 0);
            const saved = byCourse.get(courseId);

            if (!course || total === 0) return null;

            return {
                courseId: String(courseId),
                courseTitle: String(course.title ?? ""),
                lessonsDone: Math.min(Number(lessonsDone ?? 0), total),
                lessonsTotal: total,
                certificate: saved ? toCertificate(saved) : null,
            };
        }),
    );

    return list.filter((item) => item !== null);
}

export async function issueCertificate(userId: string, courseId: string) {
    const ref = certificates().doc(keyOf(userId, courseId));
    const [saved, course, progress, user] = await Promise.all([
        ref.get(),
        db.collection(collections.courses).doc(courseId).get(),
        db.collection(collections.progress).doc(`${userId}_${courseId}`).get(),
        db.collection(collections.users).doc(userId).get(),
    ]);
    const existing = saved.data();

    if (existing) return toCertificate(existing);

    const total = Number(course.data()?.lessonsTotal ?? 0);

    if (!course.data() || total === 0) throw new HttpError(404, "Curso não encontrado.");

    if (Number(progress.data()?.lessonsDone ?? 0) < total) {
        throw new HttpError(403, "Conclua todas as lições para emitir o certificado.");
    }

    const userName = toPublicUser(userId, user.data()).name.trim();

    if (!userName) throw new HttpError(400, "Preencha seu nome no perfil antes de emitir.");

    await ref.set({
        userId,
        courseId,
        code: randomBytes(9).toString("base64url"),
        courseTitle: String(course.data()?.title ?? ""),
        userName,
        lessons: total,
        hours: workloadHours[courseId] ?? 0,
        issuedAt: FieldValue.serverTimestamp(),
    });

    return toCertificate((await ref.get()).data() ?? {});
}

export async function findCertificate(code: string) {
    const found = await certificates().where("code", "==", code).limit(1).get();
    const data = found.docs[0]?.data();

    if (!data) throw new HttpError(404, "Certificado não encontrado.");

    return toCertificate(data);
}
