import { z } from "zod";

export const updateSettingsDto = z
	.object({
		serviceChargePercentage: z.coerce.number().min(0).max(100).optional(),
		taxPercentage: z.coerce.number().min(0).max(100).optional(),
	})
	.refine((v) => v.serviceChargePercentage !== undefined || v.taxPercentage !== undefined, {
		message: "At least one setting must be provided",
	});
export type UpdateSettingsRequest = z.infer<typeof updateSettingsDto>;

export interface Settings {
	serviceChargePercentage: number;
	taxPercentage: number;
}
