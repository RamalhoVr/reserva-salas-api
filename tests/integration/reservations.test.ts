import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { buildApp } from "../../src/app.js";
import { databaseUrl } from "../../src/config/env.js";
import { createPool } from "../../src/db/pool.js";
import { seedRooms } from "../../src/modules/rooms/rooms.repository.js";
const url = databaseUrl(true);
const clock = () => new Date("2031-01-01T10:00:00Z");
const pool = createPool(url);
const app = buildApp(pool, clock);
const other = buildApp(createPool(url), clock);
const start = "2031-01-01T08:00:00-03:00";
const iso = "2031-01-01T11:00:00.000Z";
const reserve = (inicio = start, salaId = 1, server = app) =>
	server.inject({
		method: "POST",
		url: "/reservas",
		payload: { salaId, inicio },
	});
const cancel = (id: string, token?: string) =>
	app.inject({
		method: "DELETE",
		url: `/reservas/${id}`,
		headers: token ? { authorization: `Bearer ${token}` } : {},
	});
const slots = (date = "2031-01-01") =>
	app.inject(`/salas/1/disponibilidade?data=${date}`);
before(async () => {
	await seedRooms(pool);
	await seedRooms(pool);
});
beforeEach(async () => {
	const client = await pool.connect();
	try {
		const db = await client.query("SELECT current_database() AS name");
		assert.equal(db.rows[0].name, "reserva_test");
		await client.query("DELETE FROM reservations");
	} finally {
		client.release();
	}
});
after(async () => {
	await Promise.all([app.close(), other.close()]);
});
test("seed idempotente e saúde", async () => {
	assert.equal((await app.inject("/health")).statusCode, 200);
	assert.equal((await app.inject("/salas")).json().length, 3);
});
test("duas instâncias disputam a vaga; cancelamento permite reservar novamente", async () => {
	assert.ok((await slots()).json().includes(iso));
	const results = await Promise.all([reserve(), reserve(iso, 1, other)]);
	assert.deepEqual(results.map((r) => r.statusCode).sort(), [201, 409]);
	assert.equal(
		results.find((r) => r.statusCode === 409)?.json().code,
		"SLOT_TAKEN",
	);
	const winner = results.find((r) => r.statusCode === 201);
	assert.ok(winner);
	const { id, tokenCancelamento } = winner.json();
	const active = await pool.query(
		"SELECT token_hash FROM reservations WHERE cancelled_at IS NULL",
	);
	assert.equal(active.rowCount, 1);
	assert.notEqual(active.rows[0].token_hash, tokenCancelamento);
	assert.ok(!(await slots()).json().includes(iso));
	assert.equal((await cancel(id)).statusCode, 401);
	assert.equal((await cancel(id, "errado")).statusCode, 403);
	for (let i = 0; i < 2; i++) {
		const result = await cancel(id, tokenCancelamento);
		assert.equal(result.statusCode, 204);
		assert.equal(result.body, "");
	}
	assert.ok((await slots()).json().includes(iso));
	const replacement = await reserve();
	assert.equal(replacement.statusCode, 201);
	assert.equal(
		(await cancel(replacement.json().id, tokenCancelamento)).statusCode,
		403,
	);
	assert.equal((await pool.query("SELECT id FROM reservations")).rowCount, 2);
});
test("limites e salas independentes", async () => {
	assert.deepEqual(
		(await Promise.all([reserve(), reserve(start, 2, other)])).map(
			(r) => r.statusCode,
		),
		[201, 201],
	);
	assert.equal((await reserve("2031-01-01T17:00-03:00")).statusCode, 201);
	for (const s of [
		"18:00-03:00",
		"07:00-03:00",
		"12:30-03:00",
		"11:00:01Z",
		"11:00:00.00001Z",
		"11:00",
	]) {
		assert.equal((await reserve(`2031-01-01T${s}`)).statusCode, 400, s);
	}
	assert.equal((await reserve("2030-12-31T11:00Z")).statusCode, 400);
	assert.equal((await reserve("2031-02-30T11:00Z")).statusCode, 400);
	assert.equal((await slots("2031-02-30")).statusCode, 400);
	assert.deepEqual((await slots("2030-12-31")).json(), []);
	assert.equal((await reserve(start, 999)).statusCode, 404);
	assert.equal(
		(await app.inject("/salas/999/disponibilidade?data=2031-01-01")).statusCode,
		404,
	);
	assert.equal(
		(await cancel("00000000-0000-4000-8000-000000000001", "abc")).statusCode,
		404,
	);
});
