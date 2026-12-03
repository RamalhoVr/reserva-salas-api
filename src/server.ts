import { buildApp } from "./app.js";
import { databaseUrl, port } from "./config/env.js";
import { createPool } from "./db/pool.js";
const app = buildApp(createPool(databaseUrl()), undefined, true);
for (const signal of ["SIGINT", "SIGTERM"])
	process.once(signal, () => void app.close());
try {
	await app.listen({ port: port(), host: "0.0.0.0" });
} catch {
	await app.close();
	process.exitCode = 1;
	console.error("Falha ao iniciar o servidor.");
}
