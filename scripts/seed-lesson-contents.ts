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
    "c-avancado": {
        folder: "c-avancado",
        units: ["preprocessador", "bits", "ponteirosav", "tipos", "estruturas", "projetos"],
    },
    "c-basico": {
        folder: "c-basico",
        units: ["primeiros", "variaveis", "operadores", "decisoes", "repeticao", "vetores"],
    },
    "c-intermediario": {
        folder: "c-intermediario",
        units: ["funcoes", "ponteiros", "textos", "structs", "memoria", "arquivos"],
    },
    "csharp-avancado": {
        folder: "csharp-avancado",
        units: ["generics", "delegados", "tipos", "padroes", "iteradores", "assincrono"],
    },
    "csharp-basico": {
        folder: "csharp-basico",
        units: ["primeiros", "variaveis", "decisoes", "repeticoes", "arrays", "metodos"],
    },
    "csharp-intermediario": {
        folder: "csharp-intermediario",
        units: ["classes", "heranca", "colecoes", "textos", "excecoes", "linq"],
    },
    "go-avancado": {
        folder: "go-avancado",
        units: ["goroutines", "canais", "sincronizacao", "contexto", "genericos", "testes"],
    },
    "go-basico": {
        folder: "go-basico",
        units: ["primeirospassos", "variaveis", "operadores", "condicoes", "repeticao", "funcoes"],
    },
    "go-intermediario": {
        folder: "go-intermediario",
        units: ["slices", "mapas", "ponteiros", "structs", "interfaces", "erros"],
    },
    "html-css-avancado": {
        folder: "html-css-avancado",
        units: ["cascata", "animacoes", "arquitetura", "adaptacao", "acessibilidade", "desempenho"],
    },
    "html-css-intermediario": {
        folder: "html-css-intermediario",
        units: ["posicao", "grade", "combinadores", "variaveis", "efeitos", "formularios"],
    },
    "java-avancado": {
        folder: "java-avancado",
        units: ["lambdas", "streams", "moderno", "concorrencia", "memoria", "projeto"],
    },
    "java-intermediario": {
        folder: "java-intermediario",
        units: ["polimorfismo", "colecoes", "excecoes", "textos", "genericos", "objetos"],
    },
    "js-intermediario": {
        folder: "js-intermediario",
        units: ["textos", "tipos", "listas", "numeros", "conjuntos", "json"],
    },
    "logica-avancado": {
        folder: "logica-avancado",
        units: ["recursao", "complexidade", "mapas", "dividir", "dinamica", "grafos"],
    },
    "logica-intermediario": {
        folder: "logica-intermediario",
        units: ["textos", "matrizes", "objetos", "busca", "ordenacao", "pilhasfilas"],
    },
    "python-avancado": {
        folder: "python-avancado",
        units: ["geradores", "decoradores", "modelos", "contextos", "tipos", "eficiencia"],
    },
    "python-intermediario": {
        folder: "python-intermediario",
        units: ["compreensoes", "textos", "estruturas", "iteracao", "erros", "classes"],
    },
    "react-avancado": {
        folder: "react-avancado",
        units: ["reducer", "desempenho", "concorrencia", "dados", "acoes", "padroes"],
    },
    "react-basico": {
        folder: "react-basico",
        units: ["primeirospassos", "componentes", "props", "eventos", "estado", "listas"],
    },
    "react-intermediario": {
        folder: "react-intermediario",
        units: ["estadocomplexo", "formularios", "efeitos", "refs", "compartilhar", "hooksproprios"],
    },
    "sql-intermediario": {
        folder: "sql-intermediario",
        units: ["filtros", "calculos", "escrita", "tabelas", "relatorios", "reuso"],
    },
    "typescript-avancado": {
        folder: "typescript-avancado",
        units: ["genericos", "operadores", "utilitarios", "mapeados", "condicionais", "seguranca"],
    },
    "typescript-basico": {
        folder: "typescript-basico",
        units: ["primeiros", "operacoes", "decisoes", "repeticoes", "funcoes", "colecoes"],
    },
    "typescript-intermediario": {
        folder: "typescript-intermediario",
        units: ["interfaces", "unioes", "assinaturas", "listas", "classes", "assincrono"],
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
