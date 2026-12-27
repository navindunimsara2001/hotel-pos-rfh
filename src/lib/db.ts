import "reflect-metadata";
import { ENTITIES } from "@entities";
import { DataSource, type EntityTarget, type Repository } from "typeorm";
import { seedDefaultStaff } from "./seed";
import { seedDemoData } from "./seed-demo";

declare global {
	var __ds: Promise<DataSource>;
}

global.__ds ??= (async () => {
	const dbDriver = (import.meta.env.DB_DRIVER ?? "sqlite") as "mongodb" | "sqlite";

	let ds: DataSource;
	console.log(`Connecting to ${dbDriver}`);
	if (dbDriver === "mongodb") {
		const MONGODB_URI = import.meta.env.MONGODB_URI;
		if (!MONGODB_URI) throw new Error("MONGODB_URI is not defined");

		ds = new DataSource({
			type: "mongodb",
			url: MONGODB_URI,
			database: "hotel-pos-rfh",
			entities: ENTITIES,
		});
	} else {
		const url = import.meta.env.SQLITE_PATH;
		if (!url && !import.meta.env.DEV) {
			throw new Error("SQLITE_PATH is required");
		}

		ds = new DataSource({
			type: "better-sqlite3",
			database: url ?? ":memory:",
			entities: ENTITIES,
			synchronize: true,
			logging: false,
		});
	}

	await ds.initialize();
	console.log(`Connected to ${dbDriver}`);

	console.log(`Attempting to seed DB`);
	await seedDemoData(ds);
	await seedDefaultStaff(ds);
	console.log(`Seeding DB complete`);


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
