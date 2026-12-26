import { actions } from "astro:actions";
import { UserSelector } from "@components/custom/user-selector";
import { useMutation } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import { Card, CardContent } from "@components/ui/card";
import { CustomerDto, type CustomerRequest } from "@dto/customer.dto";
import { type StayRoomEntry, stayRoomEntryDto } from "@dto/stay.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Customer } from "@types";
import { CustomerType } from "@types";
import { Plus } from "lucide-react";
import * as React from "react";
import { type Resolver, useForm } from "react-hook-form";
import { toast } from "sonner";
import { CustomerCreateStep } from "./steps/customer-create";
import { RoomEntryStep } from "./steps/room-entry";

type Stage = "customer" | "room";

interface SelectedCustomer {
	id: string;
	fullName: string;
	phone: string;
}

function StepDot({ active }: { active: boolean }) {
	return (
		<div className={["h-2.5 w-2.5 rounded-full transition-colors", active ? "bg-primary" : "bg-input"].join(" ")} />
	);
}

export function StayCheckinWizard() {
	const [stage, setStage] = React.useState<Stage>("customer");
	const [createMode, setCreateMode] = React.useState(false);
	const [customer, setCustomer] = React.useState<SelectedCustomer | null>(null);
	const [submitting, setSubmitting] = React.useState(false);
	const [selectorKey, setSelectorKey] = React.useState(0);

	const createForm = useForm<CustomerRequest>({
		resolver: zodResolver(CustomerDto),
		values: {
			fullName: "",
			phone: "",
			email: "",
			nicPassport: "",
			nationality: "",
			address: "",
			customerType: CustomerType.WALK_IN,
		},
	});

	const stayForm = useForm<StayRoomEntry>({
		resolver: zodResolver(stayRoomEntryDto) as Resolver<StayRoomEntry>,
		defaultValues: {
			roomNumber: "",
			roomChargeTotal: 0,
			expectedCheckOutDate: undefined as Date | undefined,
			externalReservationRef: "",
			notes: "",
		},
	});

	const resetWizard = React.useCallback(() => {
		setStage("customer");
		setCustomer(null);
		setCreateMode(false);
		setSelectorKey((k) => k + 1);
		createForm.reset({
			fullName: "",
			phone: "",
			email: "",
			nicPassport: "",
			nationality: "",
			address: "",
			customerType: CustomerType.WALK_IN,
		});
		stayForm.reset();
	}, [createForm, stayForm]);

	const createStay = useMutation({
		key: "stay",
		mutate: actions.createStay,
		onSuccess: () => {
			toast.success("Guest checked in successfully");
			resetWizard();
		},
		onError: () => {
			toast.error("Check-in failed");
			setSubmitting(false);
		},
	});

	const handleCustomerSelect = (value: { customerId: string | null; guestName: string; phone: string } | null) => {
		if (!value?.customerId) {
			resetWizard();
			return;
		}

		setCustomer({
			id: value.customerId,
			fullName: value.guestName,
			phone: value.phone,
		});
		setCreateMode(false);
		createForm.reset({
			fullName: value.guestName,
			phone: value.phone,
			email: "",
			nicPassport: "",
			nationality: "",
			address: "",
			customerType: CustomerType.WALK_IN,
		});
		setStage("customer");
	};

	const handleCreateCustomer = async (values: CustomerRequest) => {
		const result = await actions.createCustomer(values);
		if (result.error) {
			toast.error(result.error.message ?? "Failed to create customer");
			return;
		}
		const created = result.data as Customer;
		toast.success("Customer created");
		setCustomer({
			id: created.id,
			fullName: created.fullName,
			phone: created.phone,
		});
		setCreateMode(false);
		setStage("room");
	};

	const handleCheckIn = async (values: StayRoomEntry) => {
		if (!customer) return;

		setSubmitting(true);
		await createStay({
			customerId: customer.id,
			...values,
		});
		setSubmitting(false);
	};

	return (
		<Card className="mx-auto max-w-3xl">
			<CardContent className="space-y-6">
				{/* Stage 1 — select or create a customer */}
				{stage === "customer" && (
					<>
						<div className="flex max-w-lg items-center gap-2">
							<UserSelector
								key={selectorKey}
								value={null}
								onChange={handleCustomerSelect}
								includeRoomSearch={false}
								className="shrink grow"
							/>
							<Button variant="outline" size="icon-lg" className="size-10" onClick={() => setCreateMode(true)}>
								<Plus className="size-4" />
							</Button>
						</div>
						<CustomerCreateStep
							form={createForm}
							onSubmit={handleCreateCustomer}
							readonly={!createMode}
							overlay={!createMode}
						/>

						{/* Button row: reset on left, dots in center, next/create on right */}
						<div className="flex items-center justify-between pt-4">
							<Button variant="outline" onClick={resetWizard}>
								Reset
							</Button>
							<div className="flex gap-2">
								<StepDot active={true} />
								<StepDot active={false} />
							</div>
							{createMode ? (
								<Button form="create-form" type="submit" variant="orange">
									Create Customer
								</Button>
							) : customer ? (
								<Button variant="orange" onClick={() => setStage("room")}>
									Next
								</Button>
							) : (
								<Button disabled>Next</Button>
							)}
						</div>
					</>
				)}

				{/* Stage 2 — enter the room and check in */}
				{stage === "room" && customer && (
					<>
						<RoomEntryStep form={stayForm} onSubmit={handleCheckIn} />

						{/* Button row: back on left, dots in center, check in on right */}
						<div className="flex items-center justify-between pt-4">
							<Button variant="outline" onClick={resetWizard}>
								Back
							</Button>
							<div className="flex gap-2">
								<StepDot active={true} />
								<StepDot active={true} />
							</div>
							<Button form="stay-form" type="submit" variant="orange" disabled={submitting}>
								{submitting ? "Checking in…" : "Check In Guest"}
							</Button>
						</div>
					</>
				)}
			</CardContent>
		</Card>
	);
}
