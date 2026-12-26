"use client";

import { actions } from "astro:actions";
import { useWizard, Wizard } from "@components/custom/wizard";
import * as React from "react";
import { toast } from "sonner";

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

interface SearchData {
	stay: { id: string; roomNumber: string; guestName: string; status: string };
	summary: StayCheckoutSummary;
	settings: { serviceChargePercentage: number; taxPercentage: number };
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

export function CheckoutBillStep() {
	const { getStepData } = useWizard();
	const [submitting, setSubmitting] = React.useState(false);

	const search = getStepData<SearchData | null>("search");
	const stay = search?.stay ?? null;
	const summary = search?.summary ?? null;
	const settings = search?.settings ?? null;

	const subtotal = summary?.runningTotal ?? 0;
	const serviceChargePercentage = settings?.serviceChargePercentage ?? 0;
	const taxPercentage = settings?.taxPercentage ?? 0;
	const serviceCharge = summary ? round2((subtotal * serviceChargePercentage) / 100) : 0;
	const tax = summary ? round2((subtotal * taxPercentage) / 100) : 0;
	const grandTotal = round2(subtotal + serviceCharge + tax - (summary?.advancePaid ?? 0));

	const canNext = !!stay && !!summary && !!settings && !submitting;

	const onNext = async () => {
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
			toast.success("Stay checked out successfully");
			return { billId: checkoutResult.bill.id };
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Checkout failed");
			setSubmitting(false);
			return;
		}
	};

	return (
		<Wizard.Page
			id="checkout"
			title="Stay Summary"
			description="Review charges and complete checkout."
			nextLabel="Check Out"
			canNext={canNext}
			onNext={onNext}
		>
			{stay && summary && settings && (
				<div className="space-y-6">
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
							{summary.byCategory.map((cat: { category: string; total: number; count: number }) => (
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
				</div>
			)}
		</Wizard.Page>
	);
}
