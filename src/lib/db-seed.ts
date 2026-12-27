import { Staff } from "@entities/staff.entity";
import { hashPassword } from "@lib/password";
import type { DataSource } from "typeorm";
import type { DbConfig } from "./db";
import { generateId } from "./util";

/**
 * Creates a default admin staff member when the staff table is empty.
 */
export async function seedDefaultStaff(ds: DataSource, config: DbConfig): Promise<void> {

	const staffRepo = ds.getRepository(Staff);
	await staffRepo.save(
		staffRepo.create({
			id: generateId(),
			fullName: "Administrator",
			email: config.DEFAULT_ADMIN_EMAIL,
			password: await hashPassword(config.DEFAULT_ADMIN_PASSWORD),
			active: true,
		}),
	);
	console.log("Created default admin user");
}
