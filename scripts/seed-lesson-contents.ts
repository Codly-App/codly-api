// Grava no banco o texto e os exercícios de cada lição, lidos dos arquivos JSON do app.
// A API entrega esse conteúdo só a quem pode fazer a lição. Rode de novo ao corrigir qualquer texto.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { collections } from "../src/config/collections";
import { db } from "../src/config/database";

const root = resolve(
    process.env.APP_LESSONS_DIR ??
        "../codly-app/src/components/lessons/data",
);

const COURSES: Record<string, { folder: string; units: string[] }> = {
    "logica-programacao": {
        folder: "logica",
        units: ["algoritmos", "variaveis", "decisoes", "lacos", "vetores", "funcoes"],
    },
    "sql-basico": {
        folder: "sql",
        units: ["banco", "select", "where", "ordem", "agregacao", "join"],
    },
    "js-basico": {
        folder: "js",
        units: ["inicio", "variaveis", "decisoes", "lacos", "funcoes", "colecoes"],
    },
    "python-basico": {
        folder: "python",
        units: ["inicio", "variaveis", "decisoes", "lacos", "funcoes", "colecoes"],
    },
    "html-css": {
        folder: "html-css",
        units: ["estrutura", "semantica", "seletores", "caixa", "flexbox", "responsivo"],
    },
    "java-basico": {
        folder: "java",
        units: ["inicio", "variaveis", "decisoes", "lacos", "metodos", "classes"],
    },
    "postgres-basico": {
        folder: "postgres-basico",
        units: ["inicio", "tipos", "dados", "consultas", "ordem", "regras"],
    },
    "postgres-intermediario": {
        folder: "postgres-intermediario",
        units: ["juncoes", "agregacao", "subconsultas", "cte", "funcoes", "modelagem"],
    },
    "postgres-avancado": {
        folder: "postgres-avancado",
        units: ["janelas", "indices", "transacoes", "jsonb", "plpgsql", "seguranca"],
    },
    "sql-avancado": {
        folder: "sql-avancado",
        units: ["subconsultas", "joinsavancado", "casewhen", "janelas", "indices"],
    },
    "js-avancado": {
        folder: "js-avancado",
        units: [
            "arraysavancado",
            "objetos",
            "closures",
            "promises",
            "asyncawait",
            "classes",
            "erros",
        ],
    },
};

interface LessonFile {
    id: string;
    intro: string;
    theory?: unknown[];
    exercises: unknown[];
}

async function main() {
    const docs = Object.entries(COURSES).flatMap(([courseId, course]) =>
        course.units.flatMap((unit) => {
            const lessons: LessonFile[] = JSON.parse(
                readFileSync(`${root}/${course.folder}/${unit}.json`, "utf8"),
            );

            return lessons.map((lesson) => ({
                key: `${courseId}_${lesson.id}`,
                data: {
                    courseId,
                    lessonId: lesson.id,
                    intro: lesson.intro,
                    ...(lesson.theory && { theory: lesson.theory }),
                    exercises: lesson.exercises,
                },
            }));
        }),
    );

    for (let start = 0; start < docs.length; start += 400) {
        const batch = db.batch();

        for (const { key, data } of docs.slice(start, start + 400)) {
            batch.set(db.collection(collections.lessonContents).doc(key), data);
        }

        await batch.commit();
    }

    console.log(`${docs.length} conteúdos de lição gravados.`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
