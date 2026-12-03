import type { Pool } from "pg";
import { DateTime } from "luxon";
import { ApiError } from "../../shared/errors.js";
import { hashToken } from "./reservations.service.js";
import { cancelMatching, occupiedSlots } from "./access.repository.js";
import { openingHour, closingHour, zone } from "./schedule.js";
export async function availability(
	pool: Pool,
	room: number,
	date: string,
	now: Date,
) {
	const day = DateTime.fromISO(date, { zone });
	if (!day.isValid) throw new ApiError(400, "INVALID_DATE", "Data inválida.");
	const occupied = await occupiedSlots(
		pool,
		room,
		day.toJSDate(),
		day.plus({ days: 1 }).toJSDate(),
	);
	if (!occupied) throw new ApiError(404, "ROOM_NOT_FOUND", "Sala inexistente.");
	const slots: string[] = [];
	for (let hour = openingHour; hour < closingHour; hour++) {
		const slot = day.set({ hour });
		if (slot.toMillis() > now.getTime() && !occupied.has(slot.toMillis()))
			slots.push(slot.toJSDate().toISOString());
	}
	return slots;
}
export async function cancel(pool: Pool, id: string, authorization?: string) {
	const token = /^Bearer (\S+)$/i.exec(authorization ?? "")?.[1];
	if (!token)
		throw new ApiError(
			401,
			"TOKEN_REQUIRED",
			"Informe o token de cancelamento.",
		);
	const result = await cancelMatching(pool, id, hashToken(token));
	if (result === "missing")
		throw new ApiError(404, "RESERVATION_NOT_FOUND", "Reserva inexistente.");
	if (result === "forbidden")
		throw new ApiError(403, "INVALID_TOKEN", "Token incorreto.");
}
