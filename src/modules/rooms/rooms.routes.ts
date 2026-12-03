import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { listRooms } from "./rooms.repository.js";
export function roomRoutes(app: FastifyInstance, pool: Pool) {
	app.get("/salas", () => listRooms(pool));
}
