import { databaseUrl } from "../src/config/env.js";
import { createPool } from "../src/db/pool.js";
import { seedRooms } from "../src/modules/rooms/rooms.repository.js";
const pool = createPool(databaseUrl());
try {
	await seedRooms(pool);
} finally {
	await pool.end();
}
