// Grava no banco a lista de cursos do app (nome, ícone, plano e total de lições).
// Rode de novo sempre que um curso novo for criado ou mudar.

import { collections } from "../src/config/collections";
import { db } from "../src/config/database";

const courses = [
    {
        id: "logica-programacao",
        title: "Lógica de programação",
        description: "Comece do zero: algoritmos, decisões, repetições, listas e funções.",
        iconKey: "logic",
        lessonsTotal: 24,
        requiredPlan: "free",
        order: 0,
    },
    {
        id: "sql-basico",
        title: "SQL do zero",
        description: "Consultas, filtros e junções para ler qualquer banco de dados.",
        iconKey: "sql",
        lessonsTotal: 24,
        requiredPlan: "free",
        order: 1,
    },
    {
        id: "js-basico",
        title: "JavaScript do zero",
        description: "Variáveis, funções e lógica para começar a programar.",
        iconKey: "javascript",
        lessonsTotal: 24,
        requiredPlan: "free",
        order: 2,
    },
    {
        id: "sql-avancado",
        title: "SQL avançado",
        description: "Subconsultas, índices e otimização de consultas.",
        iconKey: "sql",
        lessonsTotal: 20,
        requiredPlan: "pro",
        order: 3,
    },
    {
        id: "js-avancado",
        title: "JavaScript avançado",
        description: "Assincronismo, módulos e projetos completos.",
        iconKey: "javascript",
        lessonsTotal: 28,
        requiredPlan: "pro",
        order: 4,
    },
    {
        id: "python-basico",
        title: "Python do zero",
        description: "Variáveis, decisões, laços, funções e coleções em Python.",
        iconKey: "python",
        lessonsTotal: 24,
        requiredPlan: "free",
        order: 5,
    },
    {
        id: "html-css",
        title: "HTML e CSS do zero",
        description: "Monte páginas e estilize com CSS, flexbox e layout responsivo.",
        iconKey: "web",
        lessonsTotal: 24,
        requiredPlan: "free",
        order: 6,
    },
    {
        id: "java-basico",
        title: "Java do zero",
        description: "Sintaxe, métodos e orientação a objetos em Java.",
        iconKey: "java",
        lessonsTotal: 24,
        requiredPlan: "pro",
        order: 7,
    },
    {
        id: "postgres-basico",
        title: "PostgreSQL do zero",
        description: "Tabelas, tipos, gravação e consultas no PostgreSQL.",
        iconKey: "postgresql",
        lessonsTotal: 24,
        requiredPlan: "free",
        order: 8,
    },
    {
        id: "postgres-intermediario",
        title: "PostgreSQL intermediário",
        description: "Junções, agregações, CTEs, funções e modelagem.",
        iconKey: "postgresql",
        lessonsTotal: 24,
        requiredPlan: "free",
        order: 9,
    },
    {
        id: "postgres-avancado",
        title: "PostgreSQL avançado",
        description: "Janelas, índices, transações, JSONB, triggers e segurança.",
        iconKey: "postgresql",
        lessonsTotal: 24,
        requiredPlan: "pro",
        order: 10,
    },
];

async function main() {
    const batch = db.batch();

    for (const { id, ...data } of courses) {
        batch.set(
            db.collection(collections.courses).doc(id),
            { ...data, published: true },
            { merge: true },
        );
    }

    await batch.commit();
    console.log(`${courses.length} cursos gravados.`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });