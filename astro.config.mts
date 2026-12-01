import { defineConfig, sessionDrivers } from "astro/config";
import node from "@astrojs/node";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  output: "server",
  session: {
    driver: sessionDrivers.mongodb({
      connectionString: process.env.MONGODB_URI!,
      collectionName: "sessions",
      databaseName: "hotel-pos-rfh",
    }),
  },
  vite: {
    plugins: [tailwindcss()],
  },
  adapter: node({ mode: "standalone" }),
  integrations: [react()],
});
