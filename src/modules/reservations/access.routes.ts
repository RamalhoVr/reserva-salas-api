import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { availability, cancel } from "./access.service.js";
export function accessRoutes(
	app: FastifyInstance,
	pool: Pool,
	now: () => Date,
) {
	app.get<{ Params: { id: number }; Querystring: { data: string } }>(
		"/salas/:id/disponibilidade",
		{
			schema: {
				params: {
					type: "object",
					properties: {
						id: { type: "integer", minimum: 1, maximum: 2147483647 },
					},
				},
				querystring: {
					type: "object",
					required: ["data"],
					properties: {
						data: { type: "string", pattern: "^[0-9]{4}-[0-9]{2}-[0-9]{2}$" },
					},
				},
			},
		},
		(req) => availability(pool, req.params.id, req.query.data, now()),
	);
	app.delete<{ Params: { id: string } }>(
		"/reservas/:id",
		{
			schema: {
				params: {
					type: "object",
					properties: { id: { type: "string", format: "uuid" } },
				},
			},
		},
		async (req, reply) => {
			await cancel(pool, req.params.id, req.headers.authorization);
			return reply.code(204).send();
		},
	);
}
