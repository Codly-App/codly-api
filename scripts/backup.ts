// Exporta os dados dos alunos (banco no Supabase) para arquivos JSON na pasta backups/.
// Não apaga nem altera nada no banco. A pasta backups/ tem dados pessoais: guarde em local seguro e fora do Git.
import { mkdirSync, writeFileSync } from "node:fs";
import { Timestamp } from "../src/database/values";
import { collections } from "../src/config/collections";
import { db } from "../src/config/database";

const EXPORTED = [
    collections.users,
    collections.stats,
    collections.progress,
    collections.friendships,
    collections.subscriptions,
    collections.history,
    collections.mistakes,
    collections.duos,
    collections.projects,
    collections.certificates,
    collections.reviews,
    collections.daily,
    collections.identities,
];

function plain(value: unknown): unknown {
    if (value instanceof Timestamp) return { __timestamp: value.toDate().toISOString() };
    if (Array.isArray(value)) return value.map(plain);
    if (value && typeof value === "object") {
        return Object.fromEntries(
            Object.entries(value).map(([key, item]) => [key, plain(item)]),
        );
    }

    return value;
}

async function main() {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const folder = `backups/${stamp}`;

    mkdirSync(folder, { recursive: true });

    for (const name of EXPORTED) {
        const snapshot = await db.collection(name).get();
        const docs = snapshot.docs.map((doc) => ({ id: doc.id, data: plain(doc.data()) }));

        writeFileSync(`${folder}/${name}.json`, JSON.stringify(docs, null, 2));
        console.log(`${name}: ${docs.length} documentos`);
    }
    console.log(`Backup salvo em ${folder}`);
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
