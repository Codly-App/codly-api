// Limites de quantidade de pedidos por IP e por aluno, para frear abusos.

import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { security } from "../config/security";

const base = {
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message: "Muitas requisições. Tente novamente em instantes." },
} as const;

const ipKey = (req: Request) => ipKeyGenerator(req.ip ?? "");
const userKey = (req: Request) => req.user?.id ?? ipKey(req);

export const globalLimiter = rateLimit({
    ...base,
    ...security.rateLimit.global,
    keyGenerator: ipKey,
});

export const authFailLimiter = rateLimit({
    ...base,
    ...security.rateLimit.authFailures,
    skipSuccessfulRequests: true,
    keyGenerator: ipKey,
});

export const userLimiter = rateLimit({
    ...base,
    ...security.rateLimit.user,
    keyGenerator: userKey,
});

export const writeLimiter = rateLimit({
    ...base,
    ...security.rateLimit.write,
    keyGenerator: userKey,
});