// Tarefas agendadas, chamadas pela Vercel. Só aceitam quem envia a senha CRON_SECRET.
import { timingSafeEqual } from "node:crypto";
import { Router } from "express";
import { HttpError } from "../errors/HttpError";
import { sendDailyReminders } from "../services/reminders.service";

export const cronRouter = Router();

export function isCronCall(header: string | undefined, secret: string | undefined) {
    if (!header || !secret) return false;

    const given = Buffer.from(header);
    const expected = Buffer.from(`Bearer ${secret}`);

    return given.length === expected.length && timingSafeEqual(given, expected);
}

cronRouter.get("/cron/reminders", async (req, res) => {
    if (!isCronCall(req.headers.authorization, process.env.CRON_SECRET)) {
        throw new HttpError(401, "Não autorizado.");
    }

    res.json(await sendDailyReminders());
});
