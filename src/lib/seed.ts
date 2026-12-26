import { Staff } from "@entities/staff.entity";
import { getRepository } from "@lib/db";
import { hashPassword } from "@lib/password";
import { generateId } from "./util";

export const DEFAULT_ADMIN_EMAIL = import.meta.env.SEED_ADMIN_EMAIL;
export const DEFAULT_ADMIN_PASSWORD = import.meta.env.SEED_ADMIN_PASSWORD;

/**
 * Creates a default admin staff member when the staff table is empty.
 * Idempotent: safe to call on every request; only seeds once per database.
 */
export async function seedDefaultStaff(): Promise<void> {
	const staffRepo = await getRepository(Staff);
	const existing = await staffRepo.count();
  if (existing !== 0) return;

  if (!DEFAULT_ADMIN_EMAIL || !DEFAULT_ADMIN_PASSWORD) {
    throw new Error("No staff users and SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD not set ")
  }

	await staffRepo.save(
		staffRepo.create({
			id: generateId(),
			fullName: "Administrator",
			email: DEFAULT_ADMIN_EMAIL,
			password: await hashPassword(DEFAULT_ADMIN_PASSWORD),
			active: true,
		}),
	);
}
