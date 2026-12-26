"use client";

import { actions } from "astro:actions";
import type { CustomerSelection } from "@components/custom/user-selector";
import { UserSelector } from "@components/custom/user-selector";
import { useWizard, Wizard } from "@components/custom/wizard";
import * as React from "react";
import { toast } from "sonner";

type StayRef = { id: string; roomNumber: string; guestName: string; status: string };

const getStayCheckoutSummary = actions as unknown as {
	getStayCheckoutSummary: (input: {
		id: string;
	}) => Promise<{ data: { runningTotal: number } | null; error: { message: string } | null }>;
};

interface Settings {
	serviceChargePercentage: number;
	taxPercentage: number;
}

export function CheckoutSearchStep() {
	const { reset } = useWizard();
	const [selectorKey, setSelectorKey] = React.useState(0);
	const [noStayFound, setNoStayFound] = React.useState(false);
	const [stay, setStay] = React.useState<StayRef | null>(null);
	const [summary, setSummary] = React.useState<{ runningTotal: number } | null>(null);
	const [settings, setSettings] = React.useState<Settings | null>(null);

	// Load shared settings once so later steps can compute charges.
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

	const canNext = !!stay && !!summary && !!settings;

	const onNext = async () => {
		return { stay, summary, settings };
	};

	const handleCustomerSelect = async (value: CustomerSelection | null) => {
		if (!value) {
			setSelectorKey((k) => k + 1);
			reset();
			setStay(null);
			setSummary(null);
			return;
		}

		const resolvedStayId: string | null = value.stayId;

		if (!resolvedStayId && value.customerId) {
			const result = await actions.getCustomerActiveStay({ customerId: value.customerId });
			if (result.error) {
				toast.error(result.error.message ?? "Failed to find active stay");
				return;
			}
			const found = result.data as StayRef | null;
			if (!found) {
				setNoStayFound(true);
				setStay(null);
				setSummary(null);
				return;
			}
			setNoStayFound(false);

			const summaryResult = await getStayCheckoutSummary.getStayCheckoutSummary({ id: found.id });
			if (summaryResult.error) {
				toast.error(summaryResult.error.message);
				return;
			}

			setStay(found);
			setSummary(summaryResult.data);
			return;
		}

		if (!resolvedStayId) {
			setSelectorKey((k) => k + 1);
			reset();
			setStay(null);
			setSummary(null);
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

		setStay(found.data as StayRef);
		setSummary(summaryResult.data);
	};

	return (
		<Wizard.Page
			id="search"
			title="Find Stay"
			description="Search by guest name, phone, or room number to check out a stay."
			nextLabel="Next"
			canNext={canNext}
			onNext={onNext}
		>
			<div className="space-y-6">
				<div className="flex flex-col items-center gap-2 sm:flex-row">
					<UserSelector key={selectorKey} value={null} onChange={handleCustomerSelect} includeRoomSearch={true} />
				</div>
				{noStayFound && (
					<div className="mt-10 rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive">
						No active check-in found for this customer.
					</div>
				)}
			</div>
		</Wizard.Page>
	);
}
