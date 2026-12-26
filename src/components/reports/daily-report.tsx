import { actions } from "astro:actions";
import { formatDate, formatLabel, formatMoney, localDateKey } from "@components/reports/format";
import { StatCard } from "@components/reports/stat-card";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@components/ui/card";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { Skeleton } from "@components/ui/skeleton";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@components/ui/table";
import type { DailyReport } from "@dto/report.dto";
import { Banknote, CircleDollarSign, RefreshCw, RotateCcw, Wallet } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

export function DailyReportView() {
	const [date, setDate] = React.useState(localDateKey());
	const [report, setReport] = React.useState<DailyReport | null>(null);
	const [loading, setLoading] = React.useState(true);
	const requestId = React.useRef(0);

	const load = React.useCallback(async () => {
		if (!date) return;
		const id = ++requestId.current;
		setLoading(true);
		try {
			const result = await actions.getDailyReport({ date });
			if (id !== requestId.current) return;
			if (result.error) {
				toast.error(result.error.message);
				setReport(null);
			} else {
				setReport(result.data);
			}
		} catch (error: unknown) {
			if (id !== requestId.current) return;
			toast.error(error instanceof Error ? error.message : "Failed to load daily report");
			setReport(null);
		} finally {
			if (id === requestId.current) setLoading(false);
		}
	}, [date]);

	React.useEffect(() => {
		void load();
	}, [load]);

	return (
		<div className="space-y-4">
			<Card size="sm">
				<CardContent className="flex flex-wrap items-end gap-3">
					<div className="space-y-2">
						<Label htmlFor="daily-report-date">Date</Label>
						<Input
							id="daily-report-date"
							type="date"
							value={date}
							onChange={(event) => setDate(event.target.value)}
							className="w-44"
						/>
					</div>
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
						<Skeleton className="h-56" />
						<Skeleton className="h-56" />
					</div>
				</div>
			) : (
				<>
					<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
						<StatCard
							title="Net Cash"
							value={formatMoney(report.netCash)}
							description={`${formatDate(report.date)} · ${report.paymentCount} transactions`}
							icon={Wallet}
							tone="teal"
						/>
						<StatCard
							title="Cash In"
							value={formatMoney(report.totalCashIn)}
							description={`Bill payments across ${report.billCount} bills`}
							icon={CircleDollarSign}
							tone="orange"
						/>
						<StatCard
							title="Refunds"
							value={formatMoney(report.totalRefunds)}
							description="Deducted from net cash"
							icon={RotateCcw}
							tone="orange"
						/>
						<StatCard
							title="Unbilled Advances"
							value={formatMoney(report.unbilledAdvanceDeposits)}
							description={`${report.unbilledAdvanceCount} deposits held on checked-in stays`}
							icon={Banknote}
							tone="teal"
						/>
					</div>

					<div className="grid gap-4 lg:grid-cols-2">
						<Card>
							<CardHeader>
								<CardTitle>Cash by Payment Method</CardTitle>
								<CardDescription>Net amount after refunds, including unbilled advance deposits.</CardDescription>
							</CardHeader>
							<CardContent>
								{report.byMethod.length === 0 ? (
									<p className="rounded-md border border-dashed px-3 py-6 text-center text-muted-foreground">
										No cash movements recorded
									</p>
								) : (
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Method</TableHead>
												<TableHead className="text-right">Transactions</TableHead>
												<TableHead className="text-right">Net Amount</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{report.byMethod.map((entry) => (
												<TableRow key={entry.method}>
													<TableCell className="font-medium">{formatLabel(entry.method)}</TableCell>
													<TableCell className="text-right tabular-nums">{entry.count}</TableCell>
													<TableCell className="text-right tabular-nums">{formatMoney(entry.amount)}</TableCell>
												</TableRow>
											))}
										</TableBody>
										<TableFooter>
											<TableRow>
												<TableCell>Total</TableCell>
												<TableCell className="text-right">
													{report.paymentCount + report.unbilledAdvanceCount}
												</TableCell>
												<TableCell className="text-right">{formatMoney(report.netCash)}</TableCell>
											</TableRow>
										</TableFooter>
									</Table>
								)}
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle>Cash by Bill Type</CardTitle>
								<CardDescription>Net bill payments and refunds collected on this date.</CardDescription>
							</CardHeader>
							<CardContent>
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Bill Type</TableHead>
											<TableHead className="text-right">Net Amount</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{report.byBillType.map((entry) => (
											<TableRow key={entry.billType}>
												<TableCell className="font-medium">
													{entry.billType === "STAY" ? "Stay Bills" : "Service Bills"}
												</TableCell>
												<TableCell className="text-right tabular-nums">{formatMoney(entry.amount)}</TableCell>
											</TableRow>
										))}
									</TableBody>
									<TableFooter>
										<TableRow>
											<TableCell>Bill Payments Total</TableCell>
											<TableCell className="text-right">
												{formatMoney(report.totalCashIn - report.totalRefunds)}
											</TableCell>
										</TableRow>
									</TableFooter>
								</Table>
							</CardContent>
						</Card>
					</div>
				</>
			)}
		</div>
	);
}
