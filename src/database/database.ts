// O banco usado pelos serviços: coleções, buscas, transações e gravações em lote.
import {
    applySet,
    applyUpdate,
    DocumentRef,
    DocumentSnapshot,
    QueryDocumentSnapshot,
    type SetOptions,
} from "./documents";
import type { Driver, Search, Store } from "./driver";

export function createDatabase(driver: Driver) {
    const run = <T>(work: (store: Store) => Promise<T>) => driver.transaction(work);
    const refTo = (collection: string, id: string) => new DocumentRef(run, driver, collection, id);

    class Query {
        constructor(
            protected readonly name: string,
            private readonly search: Search = { filters: [] },
        ) {}
        where(field: string, _operator: "==", value: unknown) {
            const filters: Search["filters"] = [...this.search.filters, [field, value]];

            return new Query(this.name, { ...this.search, filters });
        }
        startsWith(field: string, value: string) {
            return new Query(this.name, { ...this.search, prefix: [field, value] });
        }
        orderBy(field: string, direction: "asc" | "desc" = "asc") {
            return new Query(this.name, { ...this.search, order: [field, direction] });
        }
        limit(max: number) {
            return new Query(this.name, { ...this.search, max });
        }
        async get(store: Store = driver) {
            const rows = await store.search(this.name, this.search);
            const docs = rows.map(
                (row) => new QueryDocumentSnapshot(row.id, refTo(this.name, row.id), row.data),
            );

            return { docs, empty: docs.length === 0, size: docs.length };
        }
    }

    class Collection extends Query {
        doc(id: string) {
            return refTo(this.name, id);
        }
    }

    function transactionOn(store: Store, writes: ((store: Store) => Promise<void>)[]) {
        function get(ref: DocumentRef): Promise<DocumentSnapshot>;
        function get(query: Query): ReturnType<Query["get"]>;
        async function get(target: DocumentRef | Query) {
            if (target instanceof Query) return target.get(store);

            const data = await store.read(target.collection, target.id);

            return new DocumentSnapshot(target.id, target, data);
        }

        return {
            get,
            set(ref: DocumentRef, data: object, options?: SetOptions) {
                writes.push((target) => applySet(target, ref, data, options));
            },
            update(ref: DocumentRef, data: object) {
                writes.push((target) => applyUpdate(target, ref, data));
            },
        };
    }

    return {
        collection: (name: string) => new Collection(name),
        getAll: (...refs: DocumentRef[]) => Promise.all(refs.map((ref) => ref.get())),
        runTransaction: <T>(work: (tx: ReturnType<typeof transactionOn>) => Promise<T>) =>
            run(async (store) => {
                const writes: ((store: Store) => Promise<void>)[] = [];
                const result = await work(transactionOn(store, writes));

                for (const write of writes) await write(store);

                return result;
            }),
        batch() {
            const writes: ((store: Store) => Promise<void>)[] = [];

            return {
                set(ref: DocumentRef, data: object, options?: SetOptions) {
                    writes.push((store) => applySet(store, ref, data, options));
                },
                delete(ref: DocumentRef) {
                    writes.push((store) => store.remove(ref.collection, ref.id));
                },
                commit: () =>
                    run(async (store) => {
                        for (const write of writes) await write(store);
                    }),
            };
        },
    };
}
