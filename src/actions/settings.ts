import { defineAction } from "astro:actions";
import { updateSettingsDto } from "@dto/setting.dto";
import { getSettings, updateSettings } from "@services/setting.service";

const server = {
	// GET /settings
	getSettings: defineAction({
		accept: "json",
		handler: async () => {
			return await getSettings();
		},
	}),

	// PATCH /settings
	updateSettings: defineAction({
		accept: "json",
		input: updateSettingsDto,
		handler: async (input) => {
			return await updateSettings(input);
		},
	}),
};

export default server;
