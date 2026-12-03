import { accessRoutes } from "./modules/reservations/access.routes.js";
import { reservationRoutes } from "./modules/reservations/reservations.routes.js";
import { registerErrors } from "./shared/errors.js";
import { roomRoutes } from "./modules/rooms/rooms.routes.js";
import Fastify from "fastify";
import type { Pool } from "pg";
export function buildApp(pool: Pool, now = () => new Date(), logging = false) {
	const app = Fastify({
		logger: logging && {
			redact: ["req.headers.authorization", "tokenCancelamento"],
		},
	});
	app.addHook("onClose", async () => {
		await pool.end();
	});
	app.get("/health", async (_request, reply) => {
		try {
			await pool.query("SELECT 1");
			return { status: "ok" };
		} catch {
			return reply
				.code(503)
				.send({ code: "DATABASE_UNAVAILABLE", message: "Banco indisponível." });
		}
	});
	accessRoutes(app, pool, now);
	registerErrors(app);
	reservationRoutes(app, pool, now);
	roomRoutes(app, pool);
	return app;
}
