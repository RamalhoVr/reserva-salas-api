import type { Pool } from "pg";
export async function cancelMatching(pool: Pool, id: string, hash: string) {
	const changed = await pool.query(
		`UPDATE reservations SET cancelled_at=COALESCE(cancelled_at,now())
    WHERE id=$1 AND token_hash=$2`,
		[id, hash],
	);
	if (changed.rowCount) return "cancelled";
	const existing = await pool.query("SELECT 1 FROM reservations WHERE id=$1", [
		id,
	]);
	return existing.rowCount ? "forbidden" : "missing";
}
export async function occupiedSlots(
	pool: Pool,
	room: number,
	start: Date,
	end: Date,
) {
	const result = await pool.query<{ starts_at: Date | null }>(
		`SELECT r.starts_at FROM rooms s LEFT JOIN reservations r
    ON r.room_id=s.id AND r.cancelled_at IS NULL AND r.starts_at >= $2 AND r.starts_at < $3
    WHERE s.id=$1`,
		[room, start, end],
	);
	if (!result.rowCount) return null;
	return new Set(result.rows.map((row) => row.starts_at?.getTime()));
}
