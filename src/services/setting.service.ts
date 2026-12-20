import { type Settings, updateSettingsDto } from "@dto/setting.dto";
import { Setting } from "@models/setting.model";

export const getSettings = async (): Promise<Settings> => {
	const doc = await Setting.findOne().lean();
	if (!doc) {
		return { serviceChargePercentage: 0, taxPercentage: 0 };
	}
	return {
		serviceChargePercentage: Number(doc.serviceChargePercentage) || 0,
		taxPercentage: Number(doc.taxPercentage) || 0,
	};
};

export const updateSettings = async (rawInput: unknown): Promise<Settings> => {
	const input = updateSettingsDto.parse(rawInput);

	const update: Record<string, number> = {};
	if (input.serviceChargePercentage !== undefined) {
		update.serviceChargePercentage = input.serviceChargePercentage;
	}
	if (input.taxPercentage !== undefined) {
		update.taxPercentage = input.taxPercentage;
	}

	await Setting.updateOne({}, { $set: update }, { upsert: true });

	return await getSettings();
};
