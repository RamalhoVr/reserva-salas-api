import { createHash, randomBytes } from "node:crypto";
import pg from "pg";
import { ApiError } from "../../shared/errors.js";
import { insertReservation } from "./reservations.repository.js";
import { parseStart } from "./schedule.js";
export const hashToken = (token: string) =>
	createHash("sha256").update(token).digest("hex");
export async function reserve(
	pool: pg.Pool,
	salaId: number,
	input: string,
	now: Date,
) {
	const start = parseStart(input, now);
	const token = randomBytes(32).toString("base64url");
	try {
		const id = await insertReservation(pool, salaId, start, hashToken(token));
		return {
			id,
			salaId,
			inicio: start.toISOString(),
			tokenCancelamento: token,
		};
	} catch (error) {
		// O índice arbitra a disputa mesmo entre processos diferentes.
		if (
			error instanceof pg.DatabaseError &&
			error.code === "23505" &&
			error.constraint === "active_room_slot"
		)
			throw new ApiError(409, "SLOT_TAKEN", "Horário já reservado.");
		if (
			error instanceof pg.DatabaseError &&
			error.code === "23503" &&
			error.constraint === "reservations_room_id_fkey"
		)
			throw new ApiError(404, "ROOM_NOT_FOUND", "Sala inexistente.");
		throw error;
	}
}
