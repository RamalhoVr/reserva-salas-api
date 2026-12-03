import { runner } from "node-pg-migrate";
import { databaseUrl } from "../src/config/env.js";
await runner({
	databaseUrl: databaseUrl(process.argv.includes("--test")),
	dir: "migrations",
	direction: "up",
	migrationsTable: "schema_migrations",
	count: Infinity,
});
