"use client";

import { useWizard, Wizard } from "@components/custom/wizard";
import { BillPrintButton } from "@components/ui/bill-print-button";

function formatMoney(n: number): string {
	return new Intl.NumberFormat("en-US", { style: "currency", currency: "LKR" }).format(n);
}

type SearchData = {
	stay: { roomNumber: string; guestName: string };
	summary: { runningTotal: number; advancePaid: number; grandTotal: number };
};

export function CheckoutCompleteStep() {
	const { getStepData } = useWizard();
	const search = getStepData<SearchData | null>("search");
	const checkout = getStepData<{ billId: string; grandTotal?: number } | null>("checkout");
	const stay = search?.stay ?? null;
	const summary = search?.summary ?? null;
	const billId = checkout?.billId ?? null;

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
							<span>{formatMoney(checkout?.grandTotal ?? summary.grandTotal)}</span>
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
