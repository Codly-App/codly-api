// O banco de dados do Codly (Postgres do Supabase).

import { createDatabase } from "../database/database";
import { createPostgresDriver } from "../database/postgresDriver";
import { env } from "./env";

export const db = createDatabase(createPostgresDriver(env.DATABASE_URL));
