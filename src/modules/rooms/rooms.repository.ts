import type { Pool } from "pg";
export async function listRooms(pool: Pool) {
	return (
		await pool.query(
			"SELECT id, name AS nome, capacity AS capacidade FROM rooms ORDER BY id",
		)
	).rows;
}
export async function seedRooms(pool: Pool) {
	await pool.query(`INSERT INTO rooms VALUES (1,'Ipê',4),(2,'Cedro',6),(3,'Araucária',8)
    ON CONFLICT (id) DO NOTHING`);
}
