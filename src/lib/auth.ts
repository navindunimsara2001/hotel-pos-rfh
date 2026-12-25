import { Staff } from "@entities/staff.entity";
import { getRepository } from "@lib/db";
import { verifyPassword } from "@lib/password";
import type { AstroSession } from "astro";

export interface SessionUser {
	id: string;
	name: string;
	email: string;
	role: string;
}

export interface Session {
	user: SessionUser;
}

const SESSION_USER_KEY = "user";

export async function getSession(session: AstroSession | undefined): Promise<Session | null> {
	if (!session) return null;
	const user = await session.get<SessionUser>(SESSION_USER_KEY);
	if (!user) return null;
	return { user };
}

export async function setSession(session: AstroSession, user: SessionUser): Promise<void> {
	await session.set(SESSION_USER_KEY, user);
}

export async function clearSession(session: AstroSession): Promise<void> {
	await session.destroy();
}

export async function authenticate(email: string, password: string): Promise<SessionUser | null> {
	const staffRepo = await getRepository(Staff);
	const staff = await staffRepo.findOneBy({ email: email.toLowerCase().trim() });
	if (!staff || !staff.active) return null;

	const valid = await verifyPassword(password, staff.password);
	if (!valid) return null;

	return {
		id: staff.id,
		name: staff.fullName,
		email: staff.email,
		role: "Administrator",
	};
}
