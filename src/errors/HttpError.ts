// Erro com código HTTP (como 401 ou 404) para a API responder ao app.

export class HttpError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = "HttpError";
    }
}