import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { authFailLimiter, userLimiter } from "../middlewares/rateLimit";
import { avatarRouter } from "./avatar";
import { coursesRouter } from "./courses";
import { friendsRouter } from "./friends";
import { healthRouter } from "./health";
import { historyRouter } from "./history";
import { meRouter } from "./me";
import { usersRouter } from "./users";
import { lessonsRouter } from "./lessons";

export const routes = Router();

// Rotas públicas
routes.use(healthRouter);

// Rotas protegidas pelo Firebase Authentication
routes.use(authFailLimiter, requireAuth, userLimiter);

routes.use(meRouter);
routes.use(avatarRouter);
routes.use(lessonsRouter);
routes.use(coursesRouter);
routes.use(friendsRouter);
routes.use(historyRouter);
routes.use(usersRouter);