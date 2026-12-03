import "dotenv/config";
export function databaseUrl(test = false): string {
	const key = test ? "TEST_DATABASE_URL" : "DATABASE_URL";
	const url = new URL(process.env[key] ?? "");
	if (
		!["postgres:", "postgresql:"].includes(url.protocol) ||
		!url.hostname ||
		(test && url.pathname !== "/reserva_test")
	)
		throw new Error(`Configuração inválida: ${key}`);
	return url.href;
}
export function port() {
	const value = Number(process.env.PORT ?? 3000);
	if (!Number.isInteger(value) || value < 1 || value > 65535)
		throw new Error("PORT inválida");
	return value;
}
