// Liga o monitoramento de erros (Sentry) quando a variável SENTRY_DSN existe.
// Sem ela não faz nada. Não envia dados pessoais, corpo das requisições nem cabeçalhos.
import * as Sentry from "@sentry/node";

const dsn = process.env.SENTRY_DSN;

if (dsn) {
    Sentry.init({
        dsn,
        environment: process.env.NODE_ENV ?? "development",
        tracesSampleRate: 0,
    });
}

export async function reportError(error: unknown) {
    if (!dsn) return;

    Sentry.captureException(error);
    await Sentry.flush(2000);
}
