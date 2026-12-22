// Rota que mostra se a API está no ar e qual versão (commit) está publicada.
import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
    res.json({
        status: "ok",
        commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
    });
});
