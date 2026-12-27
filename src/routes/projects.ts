// Rotas dos projetos guiados: ver o andamento e concluir a próxima etapa.
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { writeLimiter } from "../middlewares/rateLimit";
import { projectParamSchema, projectStepSchema } from "../schemas/projects.schema";
import { listProjects, saveProjectStep } from "../services/projects.service";
import { ensureUser } from "../services/users.service";

export const projectsRouter = Router();

projectsRouter.get("/me/projects", async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    res.json(await listProjects(user.id));
});

projectsRouter.put("/me/projects/:projectId", writeLimiter, async (req, res) => {
    const user = req.user;

    if (!user) throw new HttpError(401, "Token não informado.");

    const { projectId } = projectParamSchema.parse(req.params);
    const { stepsDone } = projectStepSchema.parse(req.body);

    await ensureUser(user);
    res.json(await saveProjectStep(user.id, projectId, stepsDone));
});
