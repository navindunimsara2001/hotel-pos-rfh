import { z } from "zod";

// Query params arrive as strings when called over HTTP; coerce them like the other DTOs.
export const monthlyReportParamsDto = z.object({
	year: z.coerce.number().int().min(2000).max(2100).optional(),
	month: z.coerce.number().int().min(1).max(12).optional(),
	topN: z.coerce.number().int().min(1).max(50).default(5),
});
export type MonthlyReportParams = z.infer<typeof monthlyReportParamsDto>;

export const dailyReportParamsDto = z.object({
	date: z
		.string()
		.trim()
		.regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
		.refine((value) => {
			const [year, month, day] = value.split("-").map(Number);
			const date = new Date(year, month - 1, day);
			return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
		}, "Invalid calendar date")
		.optional(),
});
export type DailyReportParams = z.infer<typeof dailyReportParamsDto>;

export interface CategoryRevenue {
	category: string;
	revenue: number;
	sharePercent: number;
}

export interface TopItem {
	itemId: string;
	itemName: string;
	category: string;
	quantity: number;
	revenue: number;
}

export interface ResidentStayStats {
	staysCount: number;
	roomNights: number;
	roomRevenue: number;
	averageRoomChargePerStay: number;
}

export interface MonthlyReport {
	period: { year: number; month: number; from: string; to: string };
	billsCount: number;
	totalEarnings: number;
	walkInEarnings: number;
	residentEarnings: number;
	revenueByCategory: CategoryRevenue[];
	topCategory: { category: string; revenue: number } | null;
	topServiceCategory: { category: string; revenue: number } | null;
	mostDemandedItems: { dining: TopItem[]; tours: TopItem[]; massages: TopItem[] };
	residentStayStats: ResidentStayStats;
}

export interface DailyMethodTotal {
	method: string;
	amount: number;
	count: number;
}

export interface DailyReport {
	date: string;
	from: string;
	to: string;
	totalCashIn: number;
	totalRefunds: number;
	netCash: number;
	paymentCount: number;
	billCount: number;
	byMethod: DailyMethodTotal[];
	byBillType: Array<{ billType: string; amount: number }>;
	unbilledAdvanceDeposits: number;
	unbilledAdvanceCount: number;
}
