// Nome e foto que vêm do login. A pessoa consegue alterá-los, então o nome é limitado
// e a foto só vale se for do Google ou do nosso próprio armazenamento.

const NAME_MAX = 50;

export function safeName(value: unknown) {
    return typeof value === "string" ? value.trim().slice(0, NAME_MAX) : undefined;
}

export function safePicture(value: unknown, storageUrl: string) {
    if (typeof value !== "string" || !URL.canParse(value)) return undefined;

    const { protocol, hostname } = new URL(value);
    const trusted =
        hostname.endsWith(".googleusercontent.com") || hostname === new URL(storageUrl).hostname;

    return protocol === "https:" && trusted ? value : undefined;
}
