// Grava no banco a lista de lições de cada curso (ordem, tipo e XP).
// Os ids e a ordem são os mesmos das trilhas do app. Rode de novo sempre que uma lição nova for criada.
import { collections } from "../src/config/collections";
import { db } from "../src/config/database";

const LESSON_XP = 10;
const CHALLENGE_XP = 25;

const COURSES: Record<string, string[]> = {
    "logica-programacao": ["algoritmos", "variaveis", "decisoes", "lacos", "vetores", "funcoes"],
    "sql-basico": ["banco", "select", "where", "ordem", "agregacao", "join"],
    "js-basico": ["inicio", "variaveis", "decisoes", "lacos", "funcoes", "colecoes"],
    "python-basico": ["inicio", "variaveis", "decisoes", "lacos", "funcoes", "colecoes"],
    "html-css": ["estrutura", "semantica", "seletores", "caixa", "flexbox", "responsivo"],
    "java-basico": ["inicio", "variaveis", "decisoes", "lacos", "metodos", "classes"],
    "postgres-basico": ["inicio", "tipos", "dados", "consultas", "ordem", "regras"],
    "postgres-intermediario": ["juncoes", "agregacao", "subconsultas", "cte", "funcoes", "modelagem"],
    "postgres-avancado": ["janelas", "indices", "transacoes", "jsonb", "plpgsql", "seguranca"],
    "sql-avancado": ["subconsultas", "joinsavancado", "casewhen", "janelas", "indices"],
    "js-avancado": [
        "arraysavancado",
        "objetos",
        "closures",
        "promises",
        "asyncawait",
        "classes",
        "erros",
    ],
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
