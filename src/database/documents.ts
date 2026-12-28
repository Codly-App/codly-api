// Um documento (uma linha da tabela): ler, gravar, atualizar e apagar.
import type { Store } from "./driver";
import { type DocumentData, merge } from "./values";

export interface SetOptions {
    merge?: boolean;
}

export class DocumentSnapshot {
    constructor(
        readonly id: string,
        readonly ref: DocumentRef,
        private readonly stored: DocumentData | undefined,
    ) {}
    get exists() {
        return this.stored !== undefined;
    }
    data(): DocumentData | undefined {
        return this.stored ? { ...this.stored } : undefined;
    }
}

// Resultado de uma busca: o documento sempre existe.
export class QueryDocumentSnapshot extends DocumentSnapshot {
    override data(): DocumentData {
        return super.data() ?? {};
    }
}

export async function applySet(store: Store, ref: DocumentRef, data: object, options?: SetOptions) {
    const base = options?.merge ? ((await store.read(ref.collection, ref.id)) ?? {}) : {};

    await store.write(ref.collection, ref.id, merge(base, data as DocumentData, options?.merge));
}

export async function applyUpdate(store: Store, ref: DocumentRef, data: object) {
    const base = await store.read(ref.collection, ref.id);

    if (!base) throw new Error(`Documento não encontrado: ${ref.collection}/${ref.id}`);

    await store.write(ref.collection, ref.id, merge(base, data as DocumentData));
}

export class DocumentRef {
    constructor(
        private readonly run: <T>(work: (store: Store) => Promise<T>) => Promise<T>,
        private readonly store: Store,
        readonly collection: string,
        readonly id: string,
    ) {}
    async get() {
        const data = await this.store.read(this.collection, this.id);

        return new DocumentSnapshot(this.id, this, data);
    }
    set(data: object, options?: SetOptions) {
        return this.run((store) => applySet(store, this, data, options));
    }
    update(data: object) {
        return this.run((store) => applyUpdate(store, this, data));
    }
    delete() {
        return this.store.remove(this.collection, this.id);
    }
}
