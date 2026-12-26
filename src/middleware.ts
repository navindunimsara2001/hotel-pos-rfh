import { sequence } from "astro:middleware";
import { connectDb } from "@lib/db";
import { seedDemoData } from "@lib/seed";
import type { MiddlewareHandler } from "astro";

let seedPromise: Promise<void> | undefined;

const connectMongo: MiddlewareHandler = async (_, next) => {
	await connectDb();
	if (import.meta.env.DEV) {
		seedPromise ??= seedDemoData();
		await seedPromise;
	}
	return await next();
};

export const onRequest = sequence(connectMongo);
