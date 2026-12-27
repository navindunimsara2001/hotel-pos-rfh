import { defineAction } from "astro:actions";
import * as fs from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CatalogItemCreateDto, type ListCatalogItemsParams, listCatalogItemsParamsDto } from "@dto/catalog-item.dto";
import type { Paginated } from "@dto/paginated.dto";
import type { CatalogItem } from "@entities/catalog-item.entity";
import {
	createCatalogItem,
	deleteCatalogItem,
	getCatalogItems,
	updateCatalogItem,
} from "@services/catalog-item.service";
import { toPOJO } from "@utils/server";
import { z } from "astro/zod";

const uploadDir = join(fileURLToPath(new URL("../../public/uploads", import.meta.url)));

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ensureUploadDir = () => {
	try {
		fs.mkdirSync(uploadDir, { recursive: true });
	} catch {
		// Directory may already exist.
	}
};

const server = {
	getCatalogItems: defineAction({
		accept: "json",
		input: listCatalogItemsParamsDto,
		handler: async (input) => {
			return toPOJO(await getCatalogItems(input));
		},
	}),

	createCatalogItem: defineAction({
		accept: "json",
		input: CatalogItemCreateDto,
		handler: async (input) => {
			return toPOJO(await createCatalogItem(input));
		},
	}),

	uploadImage: defineAction({
		accept: "form",
		input: z.object({
			file: z.instanceof(File),
		}),
		handler: async ({ file }) => {
			ensureUploadDir();

			if (!file.type.startsWith("image/")) {
				throw new Error("File must be an image");
			}
			if (file.size > MAX_IMAGE_SIZE) {
				throw new Error("Image must be smaller than 5 MB");
			}

			const extension = file.name.split(".").pop() ?? "bin";
			const filename = `${crypto.randomUUID()}.${extension}`;
			const filePath = join(uploadDir, filename);

			const arrayBuffer = await file.arrayBuffer();
			await fs.promises.writeFile(filePath, Buffer.from(arrayBuffer));

			return { url: `/uploads/${filename}` };
		},
	}),

	updateCatalogItem: defineAction({
		accept: "json",
		input: z.object({ id: z.string() }).and(CatalogItemCreateDto),
		handler: async (input) => {
			const { id, ...data } = input;
			return toPOJO(await updateCatalogItem(id, data as z.infer<typeof CatalogItemCreateDto>));
		},
	}),

	deleteCatalogItem: defineAction({
		accept: "json",
		input: z.object({
			id: z.string(),
		}),
		handler: async (input) => {
			return await deleteCatalogItem(input.id);
		},
	}),
};

export default server;

export type { CatalogItem, ListCatalogItemsParams, Paginated };
