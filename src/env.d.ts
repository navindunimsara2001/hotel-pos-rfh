interface ImportMetaEnv {
	readonly MONGODB_URI: string;
	readonly TEST_MONGODB_URI: string;
	readonly JWT_SECRET: string;
	readonly DB_DRIVER?: "mongodb" | "sqlite";
	readonly SQLITE_PATH?: string;
	readonly SEED_ADMIN_EMAIL?: string;
	readonly SEED_ADMIN_PASSWORD?: string;
}

// biome-ignore lint/correctness/noUnusedVariables: astr env type
interface ImportMeta {
	readonly env: ImportMetaEnv;
}
