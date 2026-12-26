"use client";

import { actions } from "astro:actions";
import { useWizard, Wizard } from "@components/custom/wizard";
import { Button } from "@components/ui/button";
import { toast } from "sonner";

function formatMoney(n: number): string {
	return new Intl.NumberFormat("en-US", { style: "currency", currency: "LKR" }).format(n);
}



interface CustomerData {
	id: string;
	fullName: string;
	phone: string;
}

interface RoomData {
	roomNumber: string;
	roomChargeTotal: number;
	checkInAt?: Date;
	expectedCheckOutDate?: string;
	externalReservationRef?: string;
	notes?: string;
}

export function CheckinSummaryStep() {
	const { getStepData, reset } = useWizard();

	const customer = getStepData<CustomerData | null>("customer");
	const room = getStepData<RoomData | null>("room");

	const canNext = !!customer && !!room;

	const handleCheckIn = async () => {
		if (!customer || !room) return;

		const result = await actions.createStay({
			customerId: customer.id,
			...room,
		});

		if (result.error) {
			toast.error(result.error.message ?? "Failed to check in guest");
			return;
		}

		toast.success("Guest checked in successfully");
		reset();
	};

	return (
		<Wizard.Page
			id="summary"
			title="Summary"
			description="Review the check-in details before confirming."
			nextLabel="Check In"
			canNext={canNext}
			onNext={handleCheckIn}
			isSummary
		>
			{!customer || !room ? null : (
				<div className="space-y-6">
					<div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
						<dt className="text-muted-foreground">Guest</dt>
						<dd className="font-medium">{customer.fullName}</dd>
						<dt className="text-muted-foreground">Phone</dt>
						<dd className="font-medium">{customer.phone}</dd>
						<dt className="text-muted-foreground">Room</dt>
						<dd className="font-medium">{room.roomNumber}</dd>
						<dt className="text-muted-foreground">Room Charge Total</dt>
						<dd className="font-medium">{formatMoney(room.roomChargeTotal)}</dd>
						{room.expectedCheckOutDate && (
							<>
								<dt className="text-muted-foreground">Expected Check-Out</dt>
								<dd className="font-medium">{room.expectedCheckOutDate}</dd>
							</>
						)}
						{room.externalReservationRef && (
							<>
								<dt className="text-muted-foreground">Reservation Reference</dt>
								<dd className="font-medium">{room.externalReservationRef}</dd>
							</>
						)}
					</div>
					{room.notes && (
						<div className="rounded-lg border border-input p-4">
							<dt className="mb-1 text-sm text-muted-foreground">Notes</dt>
							<dd className="text-sm break-words">{room.notes}</dd>
						</div>
					)}
					<div className="pt-4">
						<Button type="button" onClick={handleCheckIn} disabled={!canNext} className="w-full">
							Check In
						</Button>
					</div>
				</div>
			)}
		</Wizard.Page>
	);
}
