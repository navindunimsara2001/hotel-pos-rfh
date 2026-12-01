import type { MiddlewareHandler } from "astro";
import { sequence } from "astro:middleware";
import { connectDb } from "./lib/db";

const connectMongo: MiddlewareHandler = async (_, next) => {
  await connectDb();
  return await next();
}

export const onRequest = sequence(connectMongo);
