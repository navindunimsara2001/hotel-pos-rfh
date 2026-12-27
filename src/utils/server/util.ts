import { randomBytes } from "node:crypto";

export { num, round2 } from "../number";

export const localDateKey = () => {
	const date = new Date();
	const d = date.getDate();
	const m = date.getMonth() + 1; // Month from 0 to 11
	const y = date.getFullYear();
	return "" + y + (m <= 9 ? "0" + m : m) + (d <= 9 ? "0" + d : d);
};

// 24-char hex id, compatible with the existing objectId DTO validation and both
// MongoDB (ObjectId-shaped) and SQLite (text primary key).
export const generateId = () => randomBytes(12).toString("hex");

// TypeORM entities are class instances, not plain objects. Converting to POJO
// before returning from server actions ensures clean serialization to the client.
export const toPOJO = <T>(value: T): T => {
	if (value === null || value === undefined) return value;
	if (Array.isArray(value)) return value.map((item) => toPOJO(item)) as unknown as T;

	if (typeof value !== "object") return value;
	if (value instanceof Date) return value;

	const result: Record<string, unknown> = {};
	for (const key of Object.keys(value)) {
		result[key] = toPOJO((value as Record<string, unknown>)[key]);
	}
	return result as T;
};
