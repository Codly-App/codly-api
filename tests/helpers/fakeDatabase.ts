// Banco em memória para os testes: usa a mesma lógica do banco real, sem precisar do Postgres.
// Também troca o Firebase para nada sair pela rede.
import { mock } from "node:test";
import { createDatabase } from "../../src/database/database";
import type { Driver } from "../../src/database/driver";
import { searchText } from "../../src/database/text";
import type { Data } from "../../src/database/values";

export function installFakeDatabase() {
    const store = new Map<string, Data>();
    const driver: Driver = {
        read: async (collection, id) => store.get(`${collection}/${id}`),
        write: async (collection, id, data) => {
            store.set(`${collection}/${id}`, data);
        },
        remove: async (collection, id) => {
            store.delete(`${collection}/${id}`);
        },
        search: async (collection, { filters, prefix, order, max }) => {
            let rows = [...store.entries()]
                .filter(([key]) => key.startsWith(`${collection}/`))
                .map(([key, data]) => ({ id: key.slice(collection.length + 1), data }))
                .filter(({ data }) => filters.every(([field, value]) => data[field] === value));

            if (prefix) {
                const [field, start] = prefix;

                rows = rows
                    .filter(({ data }) =>
                        searchText(String(data[field] ?? "")).startsWith(searchText(start)),
                    )
                    .sort((a, b) => String(a.data[field]).localeCompare(String(b.data[field])));
            }

            if (order) {
                const [field, direction] = order;
                const sign = direction === "desc" ? -1 : 1;

                rows = rows.sort(
                    (a, b) => sign * (Number(a.data[field] ?? 0) - Number(b.data[field] ?? 0)),
                );
            }

            return max === undefined ? rows : rows.slice(0, max);
        },
        transaction: async (run) => {
            let open = true;
            const guard = async () => {
                await new Promise((done) => setImmediate(done));
                if (!open) throw new Error("Gravação depois do fim da transação.");
            };

            try {
                return await run({
                    ...driver,
                    write: async (collection, id, data) => {
                        await guard();
                        await driver.write(collection, id, data);
                    },
                    remove: async (collection, id) => {
                        await guard();
                        await driver.remove(collection, id);
                    },
                });
            } finally {
                open = false;
            }
        },
    };
    const url = (path: string) => new URL(path, import.meta.url).href;

    mock.module(url("../../src/config/database.ts"), {
        namedExports: { db: createDatabase(driver) },
    });
    mock.module(url("../../src/config/firebase.ts"), { namedExports: {} });

    return {
        seed(collection: string, id: string, data: Data) {
            store.set(`${collection}/${id}`, data);
        },
        read(collection: string, id: string) {
            return store.get(`${collection}/${id}`);
        },
        reset() {
            store.clear();
        },
    };
}
