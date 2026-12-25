interface ImportMetaEnv {
	readonly MONGODB_URI: string;
	readonly TEST_MONGODB_URI: string;
	readonly JWT_SECRET: string;
	readonly DB_DRIVER?: "mongodb" | "sqlite";
	readonly SQLITE_PATH?: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
