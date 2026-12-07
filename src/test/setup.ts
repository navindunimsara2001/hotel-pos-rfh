import { loadEnvFile } from "node:process";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll } from "vitest";

loadEnvFile();

let mongod: MongoMemoryServer | undefined;

beforeAll(async () => {
	let uri = import.meta.env.TEST_MONGODB_URI;
	if (!uri) {
		mongod = await MongoMemoryServer.create();
		uri = mongod.getUri();
	}

	// Use a random unique database name per worker so parallel test files
	// don't share (and clobber) each other's data. Dropped in afterAll.
	const dbName = `test-db-${Math.random().toString(36).slice(2)}`;
	await mongoose.connect(uri, { dbName });
});

afterAll(async () => {
	// Drop the worker-specific database before disconnecting.
	await mongoose.connection.dropDatabase().catch(() => {
		// Ignore errors if the connection is already closed.
	});
	await mongoose.disconnect();
	if (mongod) {
		await mongod.stop();
	}
});

afterEach(async () => {
	const collections = mongoose.connection.collections;
	for (const key of Object.keys(collections)) {
		await collections[key].deleteMany({});
	}
});
