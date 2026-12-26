"use client";

import { NumberFormField } from "@components/custom/form/number-form-field";
import { TextFormField } from "@components/custom/form/text-form-field";
import { useWizard, Wizard } from "@components/custom/wizard";
import { stayRoomEntryDto } from "@dto/stay.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Resolver } from "react-hook-form";
import { useForm } from "react-hook-form";

interface RoomEntryValues {
	roomNumber: string;
	roomChargeTotal: number;
	checkInAt?: Date;
	expectedCheckOutDate?: Date;
	externalReservationRef?: string;
	notes?: string;
}

export function CheckinRoomStep() {
	const { getStepData } = useWizard();

	const { register, handleSubmit, formState, ...stayForm } = useForm<RoomEntryValues>({
		resolver: zodResolver(stayRoomEntryDto) as Resolver<RoomEntryValues>,
		defaultValues: {
			roomNumber: "",
			roomChargeTotal: 0,
			expectedCheckOutDate: undefined,
			externalReservationRef: "",
			notes: "",
		},
	});

	const customer = getStepData<{ id: string; fullName: string; phone: string } | null>("customer");

	const canNext = !!customer && formState.isValid;

	const onNext = async () => {
		return stayForm.getValues();
	};

	return (
		<Wizard.Page
			id="room"
			title="Room"
			description="Assign a room and check the guest in."
			nextLabel="Next"
			canNext={canNext}
			onNext={onNext}
		>
			<div className="space-y-4">
				<form id="stay-form" className="space-y-4">
					<TextFormField
						label="Room Number"
						error={formState.errors.roomNumber?.message}
						{...register("roomNumber")}
						placeholder="e.g. 101"
					/>
					<NumberFormField
						label="Room Charge Total"
						error={formState.errors.roomChargeTotal?.message}
						{...register("roomChargeTotal")}
						placeholder="0.00"
					/>
					<TextFormField
						label="Expected Check-Out Date"
						error={formState.errors.expectedCheckOutDate?.message}
						{...register("expectedCheckOutDate")}
						type="date"
					/>
					<TextFormField
						label="Reservation Reference"
						error={formState.errors.externalReservationRef?.message}
						{...register("externalReservationRef")}
						placeholder="Optional"
					/>
					<TextFormField
						label="Notes"
						error={formState.errors.notes?.message}
						{...register("notes")}
						placeholder="Optional"
					/>
				</form>
			</div>
		</Wizard.Page>
	);
}
