import { NumberFormField } from "@components/custom/form/number-form-field";
import { TextFormField } from "@components/custom/form/text-form-field";
import { type UseFormReturn } from "react-hook-form";

type RoomEntryValues = {
	roomNumber: string;
	roomChargeTotal: number;
	checkInAt?: Date;
	expectedCheckOutDate?: Date;
	externalReservationRef?: string;
	notes?: string;
};

interface RoomEntryStepProps {
	form: UseFormReturn<RoomEntryValues>;
	onSubmit: (values: RoomEntryValues) => void;
}

export function RoomEntryStep({ form, onSubmit }: RoomEntryStepProps) {
	const { register, handleSubmit, formState } = form;

	return (
		<form id="stay-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
	);
}
