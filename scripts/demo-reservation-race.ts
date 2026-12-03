import assert from "node:assert/strict";
import { DateTime } from "luxon";
import { buildApp } from "../src/app.js";
import { databaseUrl } from "../src/config/env.js";
import { createPool } from "../src/db/pool.js";
import { zone } from "../src/modules/reservations/schedule.js";

// Porta efêmera: a demonstração exercita HTTP real e pode coexistir com o servidor.
const app = buildApp(createPool(databaseUrl()));
try {
	const base = await app.listen({ host: "127.0.0.1", port: 0 });
	const date = DateTime.now().setZone(zone).plus({ days: 1 }).toISODate();
	const free = await fetch(`${base}/salas/1/disponibilidade?data=${date}`);
	assert.equal(
		free.status,
		200,
		"Execute as migrations e o seed antes da demonstração.",
	);
	const [inicio] = (await free.json()) as string[];
	assert.ok(inicio, "A sala 1 precisa de uma vaga livre amanhã.");
	const request = () =>
		fetch(`${base}/reservas`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ salaId: 1, inicio }),
		});
	const results = await Promise.all([request(), request()]);
	const statuses = results.map((r) => r.status).sort();
	try {
		console.log("Disputa:", statuses.join(" / "));
		assert.deepEqual(statuses, [201, 409]);
	} finally {
		for (const result of results.filter((r) => r.status === 201)) {
			const { id, tokenCancelamento } = await result.json();
			const cancelled = await fetch(`${base}/reservas/${id}`, {
				method: "DELETE",
				headers: { authorization: `Bearer ${tokenCancelamento}` },
			});
			assert.equal(cancelled.status, 204);
			console.log("Cancelamento:", cancelled.status);
		}
	}
} finally {
	await app.close();
}
