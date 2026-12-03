import { DateTime } from "luxon";
import { ApiError } from "../../shared/errors.js";
export const zone = "America/Sao_Paulo";
export const openingHour = 8;
export const closingHour = 18;
export function parseStart(input: string, now: Date) {
	const match =
		/^(\d{4}-\d\d-\d\dT\d\d:\d\d)(?::\d\d(?:\.(\d+))?)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(
			input,
		);
	const local = DateTime.fromISO(input, { zone });
	if (
		!match ||
		/[1-9]/.test(match[2] ?? "") ||
		!local.isValid ||
		local.toMillis() <= now.getTime() ||
		local.hour < openingHour ||
		local.hour >= closingHour ||
		local.minute ||
		local.second ||
		local.millisecond
	) {
		throw new ApiError(
			400,
			"INVALID_START",
			"Escolha uma hora cheia futura entre 08h e 17h em São Paulo.",
		);
	}
	return local.toJSDate();
}
