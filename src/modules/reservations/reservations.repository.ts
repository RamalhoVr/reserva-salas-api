import type { Pool } from "pg";
export async function insertReservation(
	pool: Pool,
	room: number,
	start: Date,
	hash: string,
) {
	const result = await pool.query<{ id: string }>(
		`INSERT INTO reservations(room_id,starts_at,token_hash)
    VALUES ($1,$2,$3) RETURNING id`,
		[room, start, hash],
	);
	return result.rows[0].id;
}
