// Acrescenta o aluno logado (user) ao tipo do pedido do Express.

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                email?: string;
                emailVerified: boolean;
                name?: string;
                picture?: string;
            };
        }
    }
}

export {};