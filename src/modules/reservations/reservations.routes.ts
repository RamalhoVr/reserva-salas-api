import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { reserve } from "./reservations.service.js";
export function reservationRoutes(
	app: FastifyInstance,
	pool: Pool,
	now: () => Date,
) {
	app.post<{ Body: { salaId: number; inicio: string } }>(
		"/reservas",
		{
			schema: {
				body: {
					type: "object",
					required: ["salaId", "inicio"],
					properties: {
						salaId: { type: "integer", minimum: 1, maximum: 2147483647 },
						inicio: { type: "string", maxLength: 64 },
					},
				},
			},
		},
		async (req, reply) => {
			const result = await reserve(
				pool,
				req.body.salaId,
				req.body.inicio,
				now(),
			);
			return reply.code(201).header("Cache-Control", "no-store").send(result);
		},
	);
}
