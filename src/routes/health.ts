// Rota que mostra se a API está no ar.

import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
    res.json({ status: "ok" });
});