import { collections } from "../src/config/collections";
import { db } from "../src/config/firebase";

const LESSON_XP = 10;
const CHALLENGE_XP = 25;

// Mesmos ids e mesma ordem das trilhas do app (data/sql-trail.ts e data/js-trail.ts)
const COURSES: Record<string, string[]> = {
    "sql-basico": ["banco", "select", "where", "ordem", "agregacao", "join"],
    "js-basico": ["inicio", "variaveis", "decisoes", "lacos", "funcoes", "colecoes"],
};

const lessons = Object.entries(COURSES).flatMap(([courseId, units]) =>
    units
        .flatMap((unit) => [
            ...[1, 2, 3].map((number) => ({
                lessonId: `${unit}-${number}`,
                kind: "lesson",
                xp: LESSON_XP,
            })),
            { lessonId: `${unit}-desafio`, kind: "challenge", xp: CHALLENGE_XP },
        ])
        .map((item, index) => ({ ...item, courseId, order: index + 1 })),
);

async function main() {
    const batch = db.batch();

    for (const lesson of lessons) {
        batch.set(
            db
                .collection(collections.lessons)
                .doc(`${lesson.courseId}_${lesson.lessonId}`),
            { ...lesson, published: true },
            { merge: true },
        );
    }

    await batch.commit();
    console.log(`${lessons.length} lições gravadas.`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
