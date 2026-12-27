import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
    resolve: {
        alias: {
            "@dto": path.resolve("./src/dto"),
            "@models": path.resolve("./src/models"),
            "@lib": path.resolve("./src/lib"),
            "@services": path.resolve("./src/services"),
            "@types": path.resolve("./src/types"),
                        "@entities": path.resolve("./src/entities"),
            "@test": path.resolve("./src/test"),
            "@utils": path.resolve("./src/utils"),
            "@utils/server": path.resolve("./src/utils/server"),
            "@utils/client": path.resolve("./src/utils/client"),
        },
    },
    test: {
        setupFiles: ["./src/test/setup.ts"],
        environment: "node",
        include: ["src/**/*.test.ts"],
        hookTimeout: 60000,
    },
});
