// Copia os dados do Firestore e as contas do Firebase para o Supabase. O Firebase não é alterado.
// Sem "--gravar" só conta o que existe. Pode rodar de novo: atualiza o que já foi copiado.
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp as OldTimestamp } from "firebase-admin/firestore";
import "../src/config/firebase";
import { collections } from "../src/config/collections";
import { db } from "../src/config/database";
import { supabase } from "../src/config/supabase";
import { Timestamp } from "../src/database/values";

const WRITE = process.argv.includes("--gravar");

function convert(value: unknown): unknown {
    if (value instanceof OldTimestamp) return Timestamp.fromMillis(value.toMillis());
    if (Array.isArray(value)) return value.map(convert);
    if (typeof value !== "object" || value === null) return value;

    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, convert(item)]));
}

async function copyData() {
    for (const name of Object.values(collections)) {
        if (name === collections.identities) continue;

        const snapshot = await getFirestore().collection(name).get();

        for (const doc of WRITE ? snapshot.docs : []) {
            await db.collection(name).doc(doc.id).set(convert(doc.data()) as object);
        }

        console.log(`${name}: ${snapshot.size}`);
    }
}

async function loginsByEmail() {
    const found = new Map<string, string>();

    for (let page = 1; ; page++) {
        const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 1000 });

        if (error) throw error;

        for (const user of data.users) if (user.email) found.set(user.email, user.id);

        if (data.users.length < 1000) return found;
    }
}

async function copyLogins(pageToken?: string, existing?: Map<string, string>) {
    const known = existing ?? (await loginsByEmail());
    const page = await getAuth().listUsers(1000, pageToken);

    for (const user of page.users) {
        const email = user.email?.toLowerCase();

        if (!email || !WRITE) continue;

        let authId = known.get(email);

        if (!authId) {
            const created = await supabase.auth.admin.createUser({
                email,
                email_confirm: true,
                user_metadata: { full_name: user.displayName, avatar_url: user.photoURL },
            });

            if (created.error) throw created.error;

            authId = created.data.user.id;
            known.set(email, authId);
        }

        await db.collection(collections.identities).doc(authId).set({ userId: user.uid });
    }

    console.log(`contas de login: ${page.users.length}`);

    if (page.pageToken) await copyLogins(page.pageToken, known);
}

async function main() {
    await copyData();
    await copyLogins();
    console.log(WRITE ? "Cópia concluída." : "Nada foi gravado. Rode com --gravar para copiar.");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
