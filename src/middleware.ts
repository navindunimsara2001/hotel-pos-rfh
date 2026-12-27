import { sequence } from "astro:middleware";
import { getSession } from "@utils/server";
import type { MiddlewareHandler } from "astro";

const PUBLIC_PATHS = ["/login", "/logout"];
const ASSET_PREFIXES = ["/_astro", "/favicon", "/logo.svg"];

const toPojo: MiddlewareHandler = async (context, next) => {
  const data = await next();
  console.log(data);
  return data
}

const auth: MiddlewareHandler = async (context, next) => {
	const pathname = new URL(context.request.url).pathname;

	// Static assets are always public.
	if (ASSET_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
		return await next();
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

export const onRequest = sequence(toPojo, auth);
