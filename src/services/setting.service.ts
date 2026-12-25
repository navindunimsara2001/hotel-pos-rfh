import { Setting } from "@entities/setting.entity";
import { getRepository } from "@lib/db";

type Settings = {
	serviceChargePercentage: number;
	taxPercentage: number;
};

export const getSettings = async (): Promise<Settings> => {
	const settingRepo = await getRepository(Setting);
	const doc = await settingRepo.findOne({ where: { id: "settings" } });
	if (!doc) {
		return { serviceChargePercentage: 0, taxPercentage: 0 };
	}
	const value = JSON.parse(doc.value) as Partial<Settings>;
	return {
		serviceChargePercentage: value.serviceChargePercentage ?? 0,
		taxPercentage: value.taxPercentage ?? 0,
	};
};

export const updateSettings = async (rawInput: unknown): Promise<Settings> => {
	const input = rawInput as { serviceChargePercentage?: number; taxPercentage?: number };

	const settingRepo = await getRepository(Setting);
	const existing = await settingRepo.findOne({ where: { id: "settings" } });

	const newValue: Settings = {
		serviceChargePercentage: input.serviceChargePercentage ?? 0,
		taxPercentage: input.taxPercentage ?? 0,
	};

	if (existing) {
		existing.value = JSON.stringify(newValue);
		await settingRepo.save(existing);
	} else {
		await settingRepo.save(settingRepo.create({ id: "settings", value: JSON.stringify(newValue) }));
	}

	return newValue;
};
