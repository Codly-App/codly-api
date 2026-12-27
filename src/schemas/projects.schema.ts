// Regras de validação do andamento de um projeto guiado.
import { z } from "zod";
import { type ProjectId, projectRules } from "../config/projects";

const ids = Object.keys(projectRules.projects) as [ProjectId, ...ProjectId[]];

export const projectParamSchema = z.object({ projectId: z.enum(ids) });

export const projectStepSchema = z
    .object({ stepsDone: z.number().int().min(1).max(20) })
    .strict();
