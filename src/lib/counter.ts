import { Counter } from "@entities/counter.entity";
import { getRepository } from "@lib/db";
import { localDateKey } from "@lib/util";

export async function nextNumber(prefix: string, { withDate }: { withDate?: boolean } = {}) {
	const key = withDate ? `${prefix}-${localDateKey()}` : prefix;
	const counterRepo = await getRepository(Counter);

	let doc = await counterRepo.findOneBy({ id: key });
	if (!doc) {
		doc = counterRepo.create({ id: key, seq: 1 });
		await counterRepo.save(doc);
	} else {
		doc.seq += 1;
		await counterRepo.save(doc);
	}

	return `${key}-${String(doc.seq).padStart(4, "0")}`;
}
