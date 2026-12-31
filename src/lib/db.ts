import "reflect-metadata";
import { ENTITIES, Staff } from "@entities";
import { DataSource, type EntityTarget, type Repository } from "typeorm";
import { z } from "zod";
import { seedDefaultStaff } from "./db-seed";
import { seedDemoData } from "./db-seed-demo";

const configCommon = {
	DEFAULT_ADMIN_EMAIL: z.string(),
  DEFAULT_ADMIN_PASSWORD: z.string(),
	SEED_DB: z.coerce.boolean().optional(),
};
const mongodbConfigSchema = z.object({
	DB_DRIVER: z.literal("mongodb"),
	MONGODB_URI: z.string(),
	...configCommon,
});

const sqliteConfigSchema = z.object({
	DB_DRIVER: z.literal("sqlite"),
	SQLITE_PATH: z.string(),
	...configCommon,
});

const dbEnvSchema = z.discriminatedUnion("DB_DRIVER", [mongodbConfigSchema, sqliteConfigSchema]);

export type DbConfig = z.infer<typeof dbEnvSchema>;

declare global {
	var __ds: Promise<DataSource>;
}

global.__ds ??= (async () => {
	const dbConfig: DbConfig = dbEnvSchema.parse(import.meta.env);
	const dbDriver = dbConfig.DB_DRIVER;

	let ds: DataSource;
	console.log(`Connecting to ${dbDriver}`);
	if (dbDriver === "mongodb") {
		const MONGODB_URI = dbConfig.MONGODB_URI;

		ds = new DataSource({
			type: "mongodb",
			url: MONGODB_URI,
			database: "hotel-pos-rfh",
			entities: ENTITIES,
		});
	} else {
		const url = dbConfig.SQLITE_PATH;

		ds = new DataSource({
			type: "better-sqlite3",
			database: url,
			entities: ENTITIES,
			synchronize: true,
			logging: false,
		});
	}

	await ds.initialize();
	console.log(`Connected to ${dbDriver}`);

	const staffRepo = ds.getRepository(Staff);
	const existing = await staffRepo.count();
	if (existing === 0) {
		console.log(`Seeding DB with initial data`);

		console.log(`Creating default user`);
		await seedDefaultStaff(ds, dbConfig);

		if (import.meta.env.DEV && dbConfig.SEED_DB) {
			console.log(`Adding demo data`);
			await seedDemoData(ds, dbConfig);
		}

		console.log(`Seeding DB complete`);
	}

	return ds;
})();

export const connectDb = async () => {
	await global.__ds;
};

export const getDataSource = async (): Promise<DataSource> => {
	return global.__ds;
};

export const getRepository = async <T extends object>(entity: EntityTarget<T>): Promise<Repository<T>> => {
	const ds = await global.__ds;
	return ds.getRepository(entity) as Repository<T>;
};
