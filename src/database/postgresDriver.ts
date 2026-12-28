// Guarda cada coleção numa tabela do Postgres (Supabase), no esquema "codly".
// Transações são serializáveis. A biblioteca é carregada com import(), pois a Vercel exige.
import type postgres from "postgres";
import type { Driver, Store } from "./driver";
import { ACCENTED, PLAIN, searchText } from "./text";
import { type Data, decode, encode } from "./values";

const RETRY_CODES = ["40001", "40P01"];
const ATTEMPTS = 6;

function storeOn(sql: postgres.Sql): Store {
    const table = (name: string) => sql(`codly.${name}`);
    const json = (value: unknown) => sql.json(encode(value) as postgres.JSONValue);

    return {
        async read(collection, id) {
            const [row] = await sql`select data from ${table(collection)} where id = ${id}`;

            return row ? (decode(row.data) as Data) : undefined;
        },
        async write(collection, id, data) {
            await sql`insert into ${table(collection)} (id, data) values (${id}, ${json(data)})
                on conflict (id) do update set data = excluded.data`;
        },
        async remove(collection, id) {
            await sql`delete from ${table(collection)} where id = ${id}`;
        },
        async search(collection, { filters, prefix, order, max }) {
            const where = json(Object.fromEntries(filters));
            const direction = order?.[1] === "desc" ? sql`desc` : sql`asc`;
            const name = prefix
                ? sql`translate(lower(data ->> ${prefix[0]}::text), ${ACCENTED}, ${PLAIN})`
                : sql``;
            const starting = prefix
                ? sql`and starts_with(${name}, ${searchText(prefix[1])})`
                : sql``;
            const sorted = prefix
                ? sql`order by ${name}, id`
                : order
                ? sql`and data ? ${order[0]}::text order by data -> ${order[0]}::text ${direction}, id`
                : sql`order by id`;
            const limited = max === undefined ? sql`` : sql`limit ${max}`;
            const rows = await sql`select id, data from ${table(collection)}
                where data @> ${where} ${starting} ${sorted} ${limited}`;

            return rows.map((row) => ({ id: row.id as string, data: decode(row.data) as Data }));
        },
    };
}

async function connect(url: string) {
    const { default: create } = await import("postgres");

    // prepare: false é exigido pelo pooler de transações do Supabase.
    return create(url, { prepare: false, max: 5, idle_timeout: 20 });
}

export function createPostgresDriver(url: string): Driver {
    let client: ReturnType<typeof connect> | undefined;
    const sql = () => (client ??= connect(url));
    const store = async () => storeOn(await sql());

    return {
        read: async (collection, id) => (await store()).read(collection, id),
        write: async (collection, id, data) => (await store()).write(collection, id, data),
        remove: async (collection, id) => (await store()).remove(collection, id),
        search: async (collection, search) => (await store()).search(collection, search),
        async transaction<T>(run: (store: Store) => Promise<T>) {
            const database = await sql();

            for (let attempt = 1; ; attempt++) {
                try {
                    return (await database.begin("isolation level serializable", (tx) =>
                        run(storeOn(tx as unknown as postgres.Sql)),
                    )) as T;
                } catch (error) {
                    const code = (error as { code?: string }).code ?? "";

                    if (attempt >= ATTEMPTS || !RETRY_CODES.includes(code)) throw error;

                    await new Promise((done) => setTimeout(done, Math.random() * 50 * attempt));
                }
            }
        },
    };
}
