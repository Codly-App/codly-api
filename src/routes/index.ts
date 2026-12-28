// Junta todas as rotas da API, separando as públicas das que exigem login.

import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import { authFailLimiter, userLimiter } from "../middlewares/rateLimit";
import { avatarRouter } from "./avatar";
import { certificatesRouter } from "./certificates";
import { dailyRouter } from "./daily";
import { reviewsRouter } from "./reviews";
import { verifyRouter } from "./verify";
import { pushRouter } from "./push";
import { coursesRouter } from "./courses";
import { cronRouter } from "./cron";
import { duosRouter } from "./duos";
import { mistakesRouter } from "./mistakes";
import { projectsRouter } from "./projects";
import { friendsRouter } from "./friends";
import { healthRouter } from "./health";
import { historyRouter } from "./history";
import { meRouter } from "./me";
import { usersRouter } from "./users";
import { lessonsRouter } from "./lessons";
import { tutorRouter } from "./tutor";

export const routes = Router();

routes.use(healthRouter);
routes.use(cronRouter);
routes.use(verifyRouter);

routes.use(authFailLimiter, requireAuth, userLimiter);

routes.use(meRouter);
routes.use(avatarRouter);
routes.use(pushRouter);
routes.use(lessonsRouter);
routes.use(tutorRouter);
routes.use(coursesRouter);
routes.use(friendsRouter);
routes.use(historyRouter);
routes.use(certificatesRouter);
routes.use(dailyRouter);
routes.use(reviewsRouter);
routes.use(duosRouter);
routes.use(mistakesRouter);
routes.use(projectsRouter);
routes.use(usersRouter);