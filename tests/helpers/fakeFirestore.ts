// Firestore falso que guarda tudo na memória, só para os testes de isolamento.
// Imita o que os serviços usam (doc, where, orderBy, transação) e troca o Firebase de verdade.
import { mock } from "node:test";

type Data = Record<string, unknown>;
class FakeTimestamp {
    constructor(private readonly ms: number) {}
    toMillis() {
        return this.ms;
    }
    toDate() {
        return new Date(this.ms);
    }
}

function nameOf(value: unknown) {
    return typeof value === "object" && value !== null ? value.constructor.name : "";
}

function resolveValue(current: unknown, value: unknown) {
    const name = nameOf(value);

    if (name === "NumericIncrementTransform") {
        return Number(current ?? 0) + Number((value as { operand: number }).operand);
    }
    if (name === "ServerTimestampTransform") return new FakeTimestamp(Date.now());
    if (name === "ArrayUnionTransform") {
        const list = Array.isArray(current) ? current : [];
        const items = (value as { elements: unknown[] }).elements;

        return [...list, ...items.filter((item) => !list.includes(item))];
    }

    return value;
}

function isPlainMap(value: unknown): value is Data {
    return nameOf(value) === "Object";
}

function merge(base: Data, patch: Data, deep = false): Data {
    const result: Data = { ...base };

    for (const [key, value] of Object.entries(patch)) {
        result[key] =
            deep && isPlainMap(value) && isPlainMap(base[key])
                ? merge(base[key], value, true)
                : resolveValue(base[key], value);
    }

    return result;
}

class Snap {
    constructor(
        readonly id: string,
        readonly ref: Ref,
        private readonly stored: Data | undefined,
    ) {}
    get exists() {
        return this.stored !== undefined;
    }
    data() {
        return this.stored ? { ...this.stored } : undefined;
    }
}

class Ref {
    constructor(
        private readonly store: Map<string, Data>,
        readonly collectionName: string,
        readonly id: string,
    ) {}
    private get key() {
        return `${this.collectionName}/${this.id}`;
    }
    async get() {
        return new Snap(this.id, this, this.store.get(this.key));
    }
    async set(data: Data, options?: { merge?: boolean }) {
        const base = options?.merge ? (this.store.get(this.key) ?? {}) : {};

        this.store.set(this.key, merge(base, data, Boolean(options?.merge)));
    }
    async update(data: Data) {
        const base = this.store.get(this.key);

        if (!base) throw new Error("NOT_FOUND");

        this.store.set(this.key, merge(base, data));
    }
    async delete() {
        this.store.delete(this.key);
    }
}

class Query {
    constructor(
        protected readonly store: Map<string, Data>,
        protected readonly collectionName: string,
        private readonly filters: [string, unknown][] = [],
        private readonly order?: [string, "asc" | "desc"],
        private readonly max?: number,
    ) {}
    where(field: string, _op: "==", value: unknown) {
        return new Query(this.store, this.collectionName, [...this.filters, [field, value]], this.order, this.max);
    }
    orderBy(field: string, direction: "asc" | "desc" = "asc") {
        return new Query(this.store, this.collectionName, this.filters, [field, direction], this.max);
    }
    limit(count: number) {
        return new Query(this.store, this.collectionName, this.filters, this.order, count);
    }
    async get() {
        let rows = [...this.store.entries()]
            .filter(([key]) => key.startsWith(`${this.collectionName}/`))
            .map(([key, data]) => ({ id: key.slice(this.collectionName.length + 1), data }))
            .filter(({ data }) => this.filters.every(([field, value]) => data[field] === value));

        if (this.order) {
            const [field, direction] = this.order;
            const sign = direction === "desc" ? -1 : 1;

            rows = rows.sort((a, b) => sign * (Number(a.data[field] ?? 0) - Number(b.data[field] ?? 0)));
        }

        if (this.max !== undefined) rows = rows.slice(0, this.max);

        const docs = rows.map(({ id, data }) => new Snap(id, new Ref(this.store, this.collectionName, id), data));

        return { docs, empty: docs.length === 0, size: docs.length };
    }
}

class Collection extends Query {
    doc(id: string) {
        return new Ref(this.store, this.collectionName, id);
    }
}

export function installFakeFirestore() {
    const store = new Map<string, Data>();
    const db = {
        collection: (name: string) => new Collection(store, name),
        getAll: async (...refs: Ref[]) => Promise.all(refs.map((ref) => ref.get())),
        runTransaction: async <T>(run: (tx: unknown) => Promise<T>) =>
            run({
                get: (ref: Ref) => ref.get(),
                set: (ref: Ref, data: Data, options?: { merge?: boolean }) => ref.set(data, options),
                update: (ref: Ref, data: Data) => ref.update(data),
            }),
    };

    mock.module(new URL("../../src/config/firebase.ts", import.meta.url).href, {
        namedExports: { db, firebaseAuth: {} },
    });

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
