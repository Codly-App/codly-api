// Tipos de valor do banco: datas (Timestamp) e operações como somar ou juntar listas.
// Também converte os documentos para JSON e de volta.

export type Data = Record<string, unknown>;
export type DocumentData = Data & Record<string, any>;

export class Timestamp {
    constructor(private readonly ms: number) {}

    static fromMillis(ms: number) {
        return new Timestamp(ms);
    }
    toMillis() {
        return this.ms;
    }
    toDate() {
        return new Date(this.ms);
    }
}

export class FieldValue {
    private constructor(
        readonly kind: "now" | "increment" | "union",
        readonly operand: unknown,
    ) {}

    static serverTimestamp() {
        return new FieldValue("now", null);
    }
    static increment(amount: number) {
        return new FieldValue("increment", amount);
    }
    static arrayUnion(...items: unknown[]) {
        return new FieldValue("union", items);
    }
}

function isMap(value: unknown): value is Data {
    return typeof value === "object" && value !== null && value.constructor === Object;
}

function resolve(current: unknown, value: unknown): unknown {
    if (!(value instanceof FieldValue)) {
        return isMap(value) ? merge({}, value) : value;
    }
    if (value.kind === "now") return new Timestamp(Date.now());
    if (value.kind === "increment") return Number(current ?? 0) + Number(value.operand);

    const list = Array.isArray(current) ? current : [];

    return [...list, ...(value.operand as unknown[]).filter((item) => !list.includes(item))];
}

// Com "deep", os mapas de dentro são juntados em vez de trocados. Campos undefined são ignorados.
export function merge(base: Data, patch: Data, deep = false): Data {
    const result: Data = { ...base };

    for (const [key, value] of Object.entries(patch)) {
        if (value === undefined) continue;

        const current = base[key];

        result[key] =
            deep && isMap(value) && isMap(current)
                ? merge(current, value, true)
                : resolve(current, value);
    }

    return result;
}

export function encode(value: unknown): unknown {
    if (value instanceof Timestamp) return { __ts: value.toMillis() };
    if (Array.isArray(value)) return value.map(encode);
    if (!isMap(value)) return value;

    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)]));
}

export function decode(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(decode);
    if (!isMap(value)) return value;
    if (typeof value.__ts === "number") return new Timestamp(value.__ts);

    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, decode(item)]));
}
