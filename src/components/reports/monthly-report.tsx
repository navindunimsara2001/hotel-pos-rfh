import { actions } from "astro:actions";
import { LabeledSelect } from "@components/custom/form/labeled-select";
import { formatLabel, formatMoney, MONTH_NAMES } from "@components/reports/format";
import { StatCard } from "@components/reports/stat-card";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@components/ui/card";
import { Label } from "@components/ui/label";
import { Skeleton } from "@components/ui/skeleton";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@components/ui/table";
import type { MonthlyReport, TopItem } from "@dto/report.dto";
import { BedDouble, RefreshCw, Trophy, UserRound, Wallet } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

const now = new Date();
const YEAR_OPTIONS = Array.from({ length: 8 }, (_, index) => ({
	value: now.getFullYear() - 5 + index,
	label: String(now.getFullYear() - 5 + index),
}));
const MONTH_OPTIONS = MONTH_NAMES.map((label, index) => ({ value: index + 1, label }));
const TOP_N_OPTIONS = [3, 5, 10, 20].map((value) => ({ value, label: `Top ${value}` }));

const share = (part: number, total: number) => (total > 0 ? `${((part * 100) / total).toFixed(1)}%` : "0%");

function DemandedItemsTable({ title, items }: { title: string; items: TopItem[] }) {
	return (
		<div className="space-y-2">
			<h3 className="font-heading text-sm font-semibold">{title}</h3>
			{items.length === 0 ? (
				<p className="rounded-md border border-dashed px-3 py-6 text-center text-muted-foreground">
					No paid items recorded
				</p>
			) : (
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead className="w-8">#</TableHead>
							<TableHead>Item</TableHead>
							<TableHead className="text-right">Qty</TableHead>
							<TableHead className="text-right">Revenue</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{items.map((item, index) => (
							<TableRow key={`${item.category}-${item.itemId}-${item.itemName}`}>
								<TableCell className="text-muted-foreground">{index + 1}</TableCell>
								<TableCell className="max-w-[180px] truncate font-medium" title={item.itemName}>
									{item.itemName}
								</TableCell>
								<TableCell className="text-right tabular-nums">{item.quantity}</TableCell>
								<TableCell className="text-right tabular-nums">{formatMoney(item.revenue)}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			)}
		</div>
	);
}

export function MonthlyReportView() {
	const [year, setYear] = React.useState(now.getFullYear());
	const [month, setMonth] = React.useState(now.getMonth() + 1);
	const [topN, setTopN] = React.useState(5);
	const [report, setReport] = React.useState<MonthlyReport | null>(null);
	const [loading, setLoading] = React.useState(true);
	const requestId = React.useRef(0);

	const load = React.useCallback(async () => {
		const id = ++requestId.current;
		setLoading(true);
		try {
			const result = await actions.getMonthlyReport({ year, month, topN });
			if (id !== requestId.current) return;
			if (result.error) {
				toast.error(result.error.message);
				setReport(null);
			} else {
				setReport(result.data);
			}
		} catch (error: unknown) {
			if (id !== requestId.current) return;
			toast.error(error instanceof Error ? error.message : "Failed to load monthly report");
			setReport(null);
		} finally {
			if (id === requestId.current) setLoading(false);
		}
	}, [year, month, topN]);

	React.useEffect(() => {
		void load();
	}, [load]);

	return (
		<div className="space-y-4">
			<Card size="sm">
				<CardContent className="flex flex-wrap items-end gap-3">
					<LabeledSelect label="Year" value={year} onValueChange={setYear} options={YEAR_OPTIONS} className="w-28" />
					<LabeledSelect
						label="Month"
						value={month}
						onValueChange={setMonth}
						options={MONTH_OPTIONS}
						className="w-36"
					/>
					<LabeledSelect
						label="Most demanded"
						value={topN}
						onValueChange={setTopN}
						options={TOP_N_OPTIONS}
						className="w-32"
					/>
					<Button variant="outline" size="sm" onClick={() => void load()} disabled={loading} className="ml-auto">
						<RefreshCw className={loading ? "animate-spin" : ""} />
						Refresh
					</Button>
				</CardContent>
			</Card>

			{loading || !report ? (
				<div className="space-y-4">
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<Skeleton className="h-28" />
						<Skeleton className="h-28" />
						<Skeleton className="h-28" />
						<Skeleton className="h-28" />
					</div>
					<div className="grid gap-4 lg:grid-cols-2">
						<Skeleton className="h-64" />
						<Skeleton className="h-64" />
					</div>
					<Skeleton className="h-56" />
				</div>
			) : (
				<>
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<StatCard
							title="Total Earnings"
							value={formatMoney(report.totalEarnings)}
							description={`${report.billsCount} paid, non-void bills in ${MONTH_NAMES[report.period.month - 1]} ${report.period.year}`}
							icon={Wallet}
							tone="teal"
						/>
						<StatCard
							title="Walk-in Earnings"
							value={formatMoney(report.walkInEarnings)}
							description={`${share(report.walkInEarnings, report.totalEarnings)} of total · service bills`}
							icon={UserRound}
							tone="orange"
						/>
						<StatCard
							title="Resident Earnings"
							value={formatMoney(report.residentEarnings)}
							description={`${share(report.residentEarnings, report.totalEarnings)} of total · stay bills`}
							icon={BedDouble}
							tone="teal"
						/>
						<StatCard
							title="Top Category"
							value={report.topCategory ? formatLabel(report.topCategory.category) : "—"}
							description={
								report.topCategory
									? `${formatMoney(report.topCategory.revenue)} · top service: ${
											report.topServiceCategory ? formatLabel(report.topServiceCategory.category) : "—"
										}`
									: "No paid revenue this month"
							}
							icon={Trophy}
							tone="orange"
						/>
					</div>

					<div className="grid gap-4 lg:grid-cols-2">
						<Card>
							<CardHeader>
								<CardTitle>Revenue by Category</CardTitle>
								<CardDescription>
									Includes a proportional share of bill discounts, service charge and tax.
								</CardDescription>
							</CardHeader>
							<CardContent>
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Category</TableHead>
											<TableHead className="text-right">Revenue</TableHead>
											<TableHead className="text-right">Share</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{report.revenueByCategory.map((entry) => (
											<TableRow key={entry.category}>
												<TableCell className="font-medium">{formatLabel(entry.category)}</TableCell>
												<TableCell className="text-right tabular-nums">{formatMoney(entry.revenue)}</TableCell>
												<TableCell className="text-right">
													<div className="flex items-center justify-end gap-2">
														<div className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
															<div
																className="h-full bg-teal-ink"
																style={{ width: `${Math.min(100, entry.sharePercent)}%` }}
															/>
														</div>
														<span className="w-11 text-right text-muted-foreground tabular-nums">
															{entry.sharePercent.toFixed(1)}%
														</span>
													</div>
												</TableCell>
											</TableRow>
										))}
									</TableBody>
									<TableFooter>
										<TableRow>
											<TableCell>Total</TableCell>
											<TableCell className="text-right">{formatMoney(report.totalEarnings)}</TableCell>
											<TableCell className="text-right">100%</TableCell>
										</TableRow>
									</TableFooter>
								</Table>
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle>Resident Stay Statistics</CardTitle>
								<CardDescription>From paid, non-void stay bills in this period.</CardDescription>
							</CardHeader>
							<CardContent className="grid grid-cols-2 gap-3">
								<div className="rounded-lg border p-3">
									<Label className="text-muted-foreground">Completed Stays</Label>
									<div className="mt-1 font-heading text-lg font-semibold">{report.residentStayStats.staysCount}</div>
								</div>
								<div className="rounded-lg border p-3">
									<Label className="text-muted-foreground">Room Nights</Label>
									<div className="mt-1 font-heading text-lg font-semibold">{report.residentStayStats.roomNights}</div>
								</div>
								<div className="rounded-lg border p-3">
									<Label className="text-muted-foreground">Room Revenue</Label>
									<div className="mt-1 font-heading text-lg font-semibold">
										{formatMoney(report.residentStayStats.roomRevenue)}
									</div>
								</div>
								<div className="rounded-lg border p-3">
									<Label className="text-muted-foreground">Avg Room Charge / Stay</Label>
									<div className="mt-1 font-heading text-lg font-semibold">
										{formatMoney(report.residentStayStats.averageRoomChargePerStay)}
									</div>
								</div>
							</CardContent>
						</Card>
					</div>

					<Card>
						<CardHeader>
							<CardTitle>Most Demanded Items</CardTitle>
							<CardDescription>Top {topN} dishes, tours and massages by quantity from paid bills.</CardDescription>
						</CardHeader>
						<CardContent className="grid gap-6 md:grid-cols-3">
							<DemandedItemsTable title="Dishes" items={report.mostDemandedItems.dining} />
							<DemandedItemsTable title="Tours" items={report.mostDemandedItems.tours} />
							<DemandedItemsTable title="Massages" items={report.mostDemandedItems.massages} />
						</CardContent>
					</Card>
				</>
			)}
		</div>
	);
}
