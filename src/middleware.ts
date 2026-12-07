import { sequence } from "astro:middleware";
import { connectDb } from "@lib/db";
import type { MiddlewareHandler } from "astro";

const connectMongo: MiddlewareHandler = async (_, next) => {
	await connectDb();
	return await next();
};

export const onRequest = sequence(connectMongo);
