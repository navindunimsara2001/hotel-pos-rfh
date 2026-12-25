import "reflect-metadata";
import { Bill } from "@entities/bill.entity";
import { CatalogItem } from "@entities/catalog-item.entity";
import { Counter } from "@entities/counter.entity";
import { Customer } from "@entities/customer.entity";
import { ServiceOrder } from "@entities/service-order.entity";
import { Setting } from "@entities/setting.entity";
import { Staff } from "@entities/staff.entity";
import { Stay } from "@entities/stay.entity";
import { DataSource, type EntityTarget, type Repository } from "typeorm";

declare global {
	var __ds: Promise<DataSource>;
}

const ENTITIES = [Customer, CatalogItem, Bill, Counter, ServiceOrder, Setting, Staff, Stay];

const DRIVER = (import.meta.env.DB_DRIVER ?? "sqlite") as "mongodb" | "sqlite";

global.__ds ??= (async () => {
	if (DRIVER === "mongodb") {
		const MONGODB_URI = import.meta.env.MONGODB_URI;
		if (!MONGODB_URI) throw new Error("MONGODB_URI is not defined");

		console.log("Connecting to MongoDB");
		const ds = new DataSource({
			type: "mongodb",
			url: MONGODB_URI,
			database: "hotel-pos-rfh",
			entities: ENTITIES,
		});
		await ds.initialize();
		console.log("Connected to MongoDB");
		return ds;
	}

  console.log("Connecting to SQLite");
  const url = import.meta.env.SQLITE_PATH;
  if (!url && !import.meta.env.DEV) {
    throw new Error("SQLITE_PATH is required")
  }

	const ds = new DataSource({
		type: "better-sqlite3",
		database:  url ?? ":memory:",
		entities: ENTITIES,
		synchronize: true,
		logging: false,
	});
	await ds.initialize();
	console.log("Connected to SQLite");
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
