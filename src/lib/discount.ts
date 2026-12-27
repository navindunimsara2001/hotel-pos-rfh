import { DiscountType } from "@types";

// Keep this helper browser-safe (avoid importing @lib/util, which pulls in node:crypto).
const num = (v?: number | null) => (v === null || v === undefined ? 0 : v);
const round2 = (n: number): number => Math.round(Number((n * 100).toPrecision(15))) / 100;

export interface DiscountInput {
	discountType?: string;
	discountValue?: number | null;
	/** Backward-compatible flat discount when no type/value is supplied. */
	discountAmount?: number | null;
}

export interface ResolvedDiscount {
	discountAmount: number;
	discountType: DiscountType;
	discountValue: number;
	lineTotal: number;
}

/**
 * Resolves a line discount expressed either as a fixed amount or a percentage
 * of the line's gross amount (quantity * unitPrice). The discount is capped at
 * the gross amount so a line total can never become negative.
 */
export const resolveLineDiscount = (
	unitPrice: number,
	quantity: number,
	input: DiscountInput = {},
): ResolvedDiscount => {
	const gross = round2(num(unitPrice) * num(quantity));
	const type = input.discountType === DiscountType.PERCENT ? DiscountType.PERCENT : DiscountType.AMOUNT;

	let rawValue: number;
	if (input.discountValue !== undefined && input.discountValue !== null) {
		rawValue = num(input.discountValue);
	} else {
		rawValue = num(input.discountAmount);
	}

	if (rawValue < 0) throw new Error("Discount cannot be negative");
	if (type === DiscountType.PERCENT && rawValue > 100) throw new Error("Discount percentage cannot exceed 100%");

	const discountValue = round2(Math.min(rawValue, type === DiscountType.PERCENT ? 100 : gross));
	const discountAmount =
		type === DiscountType.PERCENT ? round2((gross * discountValue) / 100) : Math.min(discountValue, gross);
	const cappedDiscount = Math.min(discountAmount, gross);

	return {
		discountAmount: cappedDiscount,
		discountType: type,
		discountValue,
		lineTotal: round2(gross - cappedDiscount),
	};
};
