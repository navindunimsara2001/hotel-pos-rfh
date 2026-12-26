"use client";

import { useWizard, Wizard } from "@components/custom/wizard";
import { BillPrintButton } from "@components/ui/bill-print-button";

function formatMoney(n: number): string {
	return new Intl.NumberFormat("en-US", { style: "currency", currency: "LKR" }).format(n);
}

function round2(n: number): number {
	return Math.round(Number((n * 100).toPrecision(15))) / 100;
}

type SearchData = {
	stay: { roomNumber: string; guestName: string };
	summary: { runningTotal: number; advancePaid: number };
	settings: { serviceChargePercentage: number; taxPercentage: number };
};

export function CheckoutCompleteStep() {
	const { getStepData } = useWizard();
	const search = getStepData<SearchData | null>("search");
	const checkout = getStepData<{ billId: string } | null>("checkout");
	const stay = search?.stay ?? null;
	const summary = search?.summary ?? null;
	const settings = search?.settings ?? null;
	const billId = checkout?.billId ?? null;

	const subtotal = summary?.runningTotal ?? 0;
	const serviceChargePercentage = settings?.serviceChargePercentage ?? 0;
	const taxPercentage = settings?.taxPercentage ?? 0;
	const serviceCharge = summary ? round2((subtotal * serviceChargePercentage) / 100) : 0;
	const tax = summary ? round2((subtotal * taxPercentage) / 100) : 0;
	const grandTotal = round2(subtotal + serviceCharge + tax - (summary?.advancePaid ?? 0));

	return (
		<Wizard.Page
			id="printed"
			title="Checkout Complete"
			description="The guest has been checked out and a bill has been generated."
			canNext={!!billId}
			isSummary
		>
			{stay && summary && (
				<div className="space-y-6">
					<div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
						<dt className="text-muted-foreground">Guest</dt>
						<dd className="font-medium">{stay.guestName}</dd>
						<dt className="text-muted-foreground">Room</dt>
						<dd className="font-medium">{stay.roomNumber}</dd>
					</div>
					<div className="space-y-1 border-t pt-2">
						<div className="flex justify-between text-sm font-semibold">
							<span>Total</span>
							<span>{formatMoney(grandTotal)}</span>
						</div>
					</div>
					<div className="flex flex-col gap-2 pt-6 sm:flex-row sm:items-center sm:justify-between">
						{billId && <BillPrintButton billId={billId} label="Print Bill" className="w-auto" />}
					</div>
				</div>
			)}
		</Wizard.Page>
	);
}
