// Confere o token de login (Supabase) de cada pedido e identifica o aluno.

import type { NextFunction, Request, Response } from "express";
import { security } from "../config/security";
import { supabase } from "../config/supabase";
import { HttpError } from "../errors/HttpError";
import { findUserId } from "../services/identities.service";

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers.authorization;

    if (!header?.startsWith("Bearer ")) {
        throw new HttpError(401, "Token não informado.");
    }

    const token = header.slice("Bearer ".length).trim();

    if (!token || token.length > security.maxTokenLength) {
        throw new HttpError(401, "Token inválido ou expirado.");
    }

    const { data } = await supabase.auth.getClaims(token).catch(() => ({ data: null }));
    const claims = data?.claims;

    if (!claims?.sub || claims.role !== "authenticated") {
        throw new HttpError(401, "Token inválido ou expirado.");
    }

    const profile = claims.user_metadata ?? {};

    req.user = {
        id: await findUserId(claims.sub),
        authId: claims.sub,
        email: claims.email,
        name: profile.full_name ?? profile.name,
        picture: profile.avatar_url ?? profile.picture,
    };

    next();
}
