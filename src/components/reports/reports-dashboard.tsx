import { DailyReportView } from "@components/reports/daily-report";
import { MonthlyReportView } from "@components/reports/monthly-report";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@components/ui/tabs";

export function ReportsDashboard() {
	return (
		<Tabs defaultValue="monthly">
			<TabsList>
				<TabsTrigger value="monthly">Monthly Analytics</TabsTrigger>
				<TabsTrigger value="daily">Daily Cash Summary</TabsTrigger>
			</TabsList>
			<TabsContent value="monthly" className="mt-4">
				<MonthlyReportView />
			</TabsContent>
			<TabsContent value="daily" className="mt-4">
				<DailyReportView />
			</TabsContent>
		</Tabs>
	);
}
