import { defineAction } from "astro:actions";
import { dailyReportParamsDto, monthlyReportParamsDto } from "@dto/report.dto";
import { getDailyReport, getMonthlyReport } from "@services/report.service";
import { toPOJO } from "@utils/server";

const server = {
	// Owner's monthly analytics (total earnings, categories, top items, stay stats)
	getMonthlyReport: defineAction({
		accept: "json",
		input: monthlyReportParamsDto,
		handler: async (input) => {
			return toPOJO(await getMonthlyReport(input));
		},
	}),

	// End-of-day cash summary
	getDailyReport: defineAction({
		accept: "json",
		input: dailyReportParamsDto,
		handler: async (input) => {
			return toPOJO(await getDailyReport(input));
		},
	}),
};

export default server;
