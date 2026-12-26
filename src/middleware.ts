import { sequence } from "astro:middleware";
import { getSession } from "@lib/auth";
import { connectDb } from "@lib/db";
import { seedDefaultStaff, seedDemoData } from "@lib/seed";
import type { MiddlewareHandler } from "astro";

const PUBLIC_PATHS = ["/login", "/logout"];
const ASSET_PREFIXES = ["/_astro", "/favicon", "/logo.svg"];

let seedPromise: Promise<void> | undefined;
let hasSeeded = false;

const connectDbMiddleware: MiddlewareHandler = async (_, next) => {
	await connectDb();
	if (import.meta.env.DEV) {
		seedPromise ??= seedDemoData();
		await seedPromise;
	}
	return await next();
};

const auth: MiddlewareHandler = async (context, next) => {
	const pathname = new URL(context.request.url).pathname;

	// Static assets are always public.
	if (ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
		return await next();
	}

	// Seed a default admin account so there is at least one login.
	if (!hasSeeded) {
		hasSeeded = true;
		await seedDefaultStaff();
	}

	// Auth routes are public; redirect already-authenticated users away from login.
	if (PUBLIC_PATHS.includes(pathname)) {
		const session = await getSession(context.session);
		if (session?.user && pathname === "/login") {
			return context.redirect("/");
		}
		return await next();
	}

	// All other pages and actions require a valid session.
	const session = await getSession(context.session);
	if (!session?.user) {
		if (pathname.startsWith("/_actions/")) {
			return new Response(JSON.stringify({ error: "Unauthorized" }), {
				status: 401,
				headers: { "content-type": "application/json" },
			});
		}
		return context.redirect("/login");
	}

	return await next();
};

export const onRequest = sequence(connectDbMiddleware, auth);
