import type { FastifyInstance } from "fastify";
export class ApiError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
	) {
		super(message);
	}
}
export function registerErrors(app: FastifyInstance) {
	app.setNotFoundHandler((_req, reply) =>
		reply
			.code(404)
			.send({ code: "ROUTE_NOT_FOUND", message: "Rota inexistente." }),
	);
	app.setErrorHandler((error: Error & { statusCode?: number }, _req, reply) => {
		if (error instanceof ApiError)
			return reply
				.code(error.status)
				.send({ code: error.code, message: error.message });
		const status = error.statusCode ?? 500;
		return reply
			.code(status)
			.send(
				status < 500
					? { code: "INVALID_REQUEST", message: "Requisição inválida." }
					: { code: "INTERNAL_ERROR", message: "Falha interna." },
			);
	});
}
