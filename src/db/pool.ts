import pg from "pg";
export function createPool(connectionString: string) {
	const pool = new pg.Pool({
		connectionString,
		connectionTimeoutMillis: 3000,
		statement_timeout: 5000,
	});
	pool.on("error", () =>
		console.error("Conexão ociosa com PostgreSQL interrompida."),
	);
	return pool;
}
