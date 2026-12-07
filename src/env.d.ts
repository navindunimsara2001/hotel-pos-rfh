interface ImportMetaEnv {
	readonly MONGODB_URI: string;
	readonly TEST_MONGODB_URI: string;
	readonly JWT_SECRET: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
