// O que um armazenamento precisa saber fazer. Há um para o Postgres e um em memória para os testes.
import type { Data } from "./values";

export interface Row {
    id: string;
    data: Data;
}

export interface Search {
    filters: [string, unknown][];
    prefix?: [string, string];
    order?: [string, "asc" | "desc"];
    max?: number;
}

export interface Store {
    read(collection: string, id: string): Promise<Data | undefined>;
    write(collection: string, id: string, data: Data): Promise<void>;
    remove(collection: string, id: string): Promise<void>;
    search(collection: string, search: Search): Promise<Row[]>;
}

export interface Driver extends Store {
    transaction<T>(run: (store: Store) => Promise<T>): Promise<T>;
}
