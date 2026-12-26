import { actions } from "astro:actions";
import type { CustomerSelection } from "@components/custom/user-selector";
import { UserSelector } from "@components/custom/user-selector";
import { BillPrintButton } from "@components/ui/bill-print-button";
import { Button } from "@components/ui/button";
import { Card, CardContent } from "@components/ui/card";
import * as React from "react";
import { toast } from "sonner";

type Stage = "search" | "checkout" | "printed";

interface StayCheckoutSummary {
	stayId: string;
	roomNumber: string;
	guestName: string;
	status: string;
	roomChargeTotal: number;
	unbilledServices: number;
	unbilledOrderCount: number;
	runningTotal: number;
	advancePaid: number;
	estimatedBalanceDue: number;
	byCategory: Array<{ category: string; total: number; count: number }>;
}

interface Settings {
	serviceChargePercentage: number;
	taxPercentage: number;
}

const CATEGORY_LABELS: Record<string, string> = {
	DINING: "Dining",
	TOUR: "Tours",
	MASSAGE: "Massages",
};

function formatMoney(n: number): string {
	return new Intl.NumberFormat("en-US", { style: "currency", currency: "LKR" }).format(n);
}

function round2(n: number): number {
	return Math.round(Number((n * 100).toPrecision(15))) / 100;
}

function StepDot({ active }: { active: boolean }) {
	return (
		<div className={["h-2.5 w-2.5 rounded-full transition-colors", active ? "bg-primary" : "bg-input"].join(" ")} />
	);
}

export function StayCheckoutWizard() {
	const [stage, setStage] = React.useState<Stage>("search");
	const [stay, setStay] = React.useState<{ id: string; roomNumber: string; guestName: string; status: string } | null>(
		null,
	);
	const [summary, setSummary] = React.useState<StayCheckoutSummary | null>(null);
	const [settings, setSettings] = React.useState<Settings | null>(null);
	const [submitting, setSubmitting] = React.useState(false);
	const [selectorKey, setSelectorKey] = React.useState(0);
	const [noStayFound, setNoStayFound] = React.useState(false);
	const [billId, setBillId] = React.useState<string | null>(null);

	const resetWizard = React.useCallback(() => {
		setStage("search");
		setStay(null);
		setSummary(null);
		setNoStayFound(false);
		setSelectorKey((k) => k + 1);
		setBillId(null);
	}, []);

	const handleCheckout = async () => {
		if (!stay?.id || !settings) return;

		setSubmitting(true);
		try {
			const result = await actions.checkoutStay({
				stayId: stay.id,
				serviceChargePercent: settings.serviceChargePercentage,
				taxPercent: settings.taxPercentage,
			});
			if (result.error) {
				toast.error(result.error.message ?? "Checkout failed");
				setSubmitting(false);
				return;
			}
			const checkoutResult = result.data as { bill: { id: string } };
			setBillId(checkoutResult.bill.id);
			toast.success("Stay checked out successfully");
			setStage("printed");
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Checkout failed");
			setSubmitting(false);
		}
	};

	React.useEffect(() => {
		let cancelled = false;
		actions.getSettings().then((result) => {
			if (!cancelled && !result.error) {
				setSettings(result.data);
			}
		});
		return () => {
			cancelled = true;
		};
	}, []);

	const getStayCheckoutSummary = actions as unknown as {
		getStayCheckoutSummary: (input: {
			id: string;
		}) => Promise<{ data: StayCheckoutSummary | null; error: { message: string } | null }>;
	};

	const handleCustomerSelect = async (value: CustomerSelection | null) => {
		if (!value) {
			resetWizard();
			return;
		}

		const resolvedStayId: string | null = value.stayId;

		if (!resolvedStayId && value.customerId) {
			const result = await actions.getCustomerActiveStay({ customerId: value.customerId });
			if (result.error) {
				toast.error(result.error.message ?? "Failed to find active stay");
				return;
			}
			const found = result.data as { id: string; roomNumber: string; guestName: string; status: string } | null;
			if (!found) {
				setNoStayFound(true);
				return;
			}
			setNoStayFound(false);
			setStay(found);

			const summaryResult = await getStayCheckoutSummary.getStayCheckoutSummary({ id: found.id });
			if (summaryResult.error) {
				toast.error(summaryResult.error.message);
				return;
			}
			setSummary(summaryResult.data as StayCheckoutSummary);
			setStage("checkout");
			return;
		}

		if (!resolvedStayId) {
			resetWizard();
			return;
		}

		const summaryResult = await getStayCheckoutSummary.getStayCheckoutSummary({ id: resolvedStayId });
		if (summaryResult.error) {
			toast.error(summaryResult.error.message);
			return;
		}

		const found = await actions.getStayById({ id: resolvedStayId });
		if (found.error || !found.data) {
			toast.error("Stay not found");
			return;
		}

		setStay(found.data as { id: string; roomNumber: string; guestName: string; status: string });
		setSummary(summaryResult.data as StayCheckoutSummary);
		setStage("checkout");
	};

	const subtotal = summary?.runningTotal ?? 0;
	const serviceChargePercentage = settings?.serviceChargePercentage ?? 0;
	const taxPercentage = settings?.taxPercentage ?? 0;
	const serviceCharge = summary ? round2((subtotal * serviceChargePercentage) / 100) : 0;
	const tax = summary ? round2((subtotal * taxPercentage) / 100) : 0;
	const grandTotal = round2(subtotal + serviceCharge + tax - (summary?.advancePaid ?? 0));

	return (
		<Card className="mx-auto max-w-3xl">
			<CardContent className="space-y-6">
				{/* Stage 1 — search for a customer or room */}
				{stage === "search" && (
					<>
						<h2 className="text-xl font-semibold">Find Stay</h2>
						<p className="text-sm text-muted-foreground">
							Search by guest name, phone, or room number to check out a stay.
						</p>
						{noStayFound && (
							<div className="mb-4 rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
								No active check-in found for this customer.
							</div>
						)}
						<div className="flex flex-col items-center gap-2 sm:flex-row">
							<UserSelector key={selectorKey} value={null} onChange={handleCustomerSelect} includeRoomSearch={true} />
						</div>
					</>
				)}

				{/* Stage 2 — stay summary and checkout */}
				{stage === "checkout" && stay && summary && settings && (
					<>
						<h2 className="text-xl font-semibold">Stay Summary</h2>
						<div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
							<dt className="text-muted-foreground">Guest</dt>
							<dd className="font-medium">{summary.guestName}</dd>
							<dt className="text-muted-foreground">Room</dt>
							<dd className="font-medium">{summary.roomNumber}</dd>
							<dt className="text-muted-foreground">Status</dt>
							<dd className="font-medium capitalize">{summary.status.toLowerCase()}</dd>
						</div>

						<div className="space-y-3">
							<h3 className="text-sm font-medium">Charges</h3>
							<div className="space-y-2">
								<div className="flex justify-between text-sm">
									<span className="text-muted-foreground">Room charge</span>
									<span>{formatMoney(summary.roomChargeTotal)}</span>
								</div>
								{summary.byCategory.map((cat) => (
									<div key={cat.category} className="flex justify-between text-sm">
										<span className="text-muted-foreground">
											{CATEGORY_LABELS[cat.category] ?? cat.category} ({cat.count})
										</span>
										<span>{formatMoney(cat.total)}</span>
									</div>
								))}
								{summary.byCategory.length === 0 && (
									<p className="text-sm text-muted-foreground">No unbilled service charges</p>
								)}
							</div>
							<div className="space-y-1 border-t pt-2">
								<div className="flex justify-between text-sm">
									<span>Unbilled services</span>
									<span>{formatMoney(summary.unbilledServices)}</span>
								</div>
								<div className="flex justify-between text-sm font-medium">
									<span>Running total</span>
									<span>{formatMoney(summary.runningTotal)}</span>
								</div>
								<div className="flex justify-between text-sm">
									<span className="text-muted-foreground">Service charge ({serviceChargePercentage}%)</span>
									<span>{formatMoney(serviceCharge)}</span>
								</div>
								<div className="flex justify-between text-sm">
									<span className="text-muted-foreground">Tax ({taxPercentage}%)</span>
									<span>{formatMoney(tax)}</span>
								</div>
								<div className="flex justify-between text-sm">
									<span className="text-muted-foreground">Advance paid</span>
									<span>- {formatMoney(summary.advancePaid)}</span>
								</div>
								<div className="flex justify-between text-sm font-semibold">
									<span>Total</span>
									<span>{formatMoney(grandTotal)}</span>
								</div>
							</div>
						</div>

						<div className="flex flex-col gap-2 pt-4 sm:flex-row sm:items-center sm:justify-between">
							<Button variant="outline" onClick={() => resetWizard()}>
								Back
							</Button>
							<div className="flex gap-2">
								<StepDot active={true} />
								<StepDot active={true} />
							</div>
							<Button variant="orange" onClick={handleCheckout} disabled={submitting}>
								{submitting ? (
									<>
										<svg
											className="mr-2 h-4 w-4 animate-spin"
											xmlns="http://www.w3.org/2000/svg"
											fill="none"
											viewBox="0 0 24 24"
										>
											<circle
												className="opacity-25"
												cx="12"
												cy="12"
												r="10"
												stroke="currentColor"
												strokeWidth="4"
											></circle>
											<path
												className="opacity-75"
												fill="currentColor"
												d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
											></path>
										</svg>
										Checking out...
									</>
								) : (
									"Check Out"
								)}
							</Button>
						</div>
					</>
				)}

				{/* Stage 3 — checkout complete, show print button */}
				{stage === "printed" && stay && summary && settings && (
					<>
						<h2 className="text-xl font-semibold">Checkout Complete</h2>
						<p className="text-sm text-muted-foreground">
							The guest has been checked out and a bill has been generated.
						</p>
						<div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
							<dt className="text-muted-foreground">Guest</dt>
							<dd className="font-medium">{summary.guestName}</dd>
							<dt className="text-muted-foreground">Room</dt>
							<dd className="font-medium">{summary.roomNumber}</dd>
						</div>
						<div className="space-y-1 border-t pt-2">
							<div className="flex justify-between text-sm font-semibold">
								<span>Total</span>
								<span>{formatMoney(grandTotal)}</span>
							</div>
						</div>
						<div className="flex flex-col gap-2 pt-6 sm:flex-row sm:items-center sm:justify-between">
							<Button variant="outline" onClick={() => resetWizard()}>
								New Checkout
							</Button>
							{billId && <BillPrintButton billId={billId} label="Print Bill" className="w-auto" />}
						</div>
					</>
				)}
			</CardContent>
		</Card>
	);
}
