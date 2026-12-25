import { loadEnvFile } from "node:process";
import { Bill } from "@entities/bill.entity";
import { CatalogItem } from "@entities/catalog-item.entity";
import { Counter } from "@entities/counter.entity";
import { Customer } from "@entities/customer.entity";
import { ServiceOrder } from "@entities/service-order.entity";
import { Setting } from "@entities/setting.entity";
import { Staff } from "@entities/staff.entity";
import { Stay } from "@entities/stay.entity";
import { DataSource, type EntityTarget, type ObjectLiteral } from "typeorm";
import { afterAll, beforeAll, beforeEach } from "vitest";

loadEnvFile();

const ENTITIES = [Customer, CatalogItem, Bill, Counter, ServiceOrder, Setting, Staff, Stay];

let ds: DataSource | undefined;

export const getTestRepo = <T extends ObjectLiteral>(entity: EntityTarget<T>) => {
	if (!ds) throw new Error("DataSource not initialized");
	return ds.getRepository(entity);
};

async function createDataSource() {
	const newDs = new DataSource({
		type: "better-sqlite3",
		database: `:memory:`,
		entities: ENTITIES,
		synchronize: true,
		logging: false,
	});
	await newDs.initialize();
	return newDs;
}

beforeAll(async () => {
	ds = await createDataSource();
	(globalThis as { __ds?: Promise<DataSource> }).__ds = Promise.resolve(ds);
});

afterAll(async () => {
	if (ds) {
		await ds.destroy();
	}
});

beforeEach(async () => {
	if (ds) {
		await ds.destroy();
	}
	ds = await createDataSource();
	(globalThis as { __ds?: Promise<DataSource> }).__ds = Promise.resolve(ds);
});
