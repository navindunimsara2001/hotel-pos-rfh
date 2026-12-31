"use client";

import type { BillMode } from "@dto/service-order.dto";
import { PaymentMethod } from "@types";
import { cn } from "cn";
import * as React from "react";
import { LabeledSelect } from "../../custom/form/labeled-select";
import { type CustomerSelection, UserSelector } from "../../custom/user-selector";

type ChargeMode = "room_charge" | "customer_buy" | "walk_in";

const billingOptions: {value:ChargeMode, label: string}[] = [
	{ value: "room_charge", label: "Charge to Room" },
	{ value: "customer_buy", label: "Pay Now" },
	{ value: "walk_in", label: "Walk In (Pay Now)" },
];

interface BillModeSelectProps {
	value?: BillMode | null;
	onChange: (value: BillMode | null) => void;
	className?: string;
}

// Derive the exposed BillMode from the current selection dimensions.
// An incomplete selection (e.g. no stay/customer when required) is invalid and
// represented as null.
const toBillMode = (billingMode: ChargeMode, customerSelection: CustomerSelection | null): BillMode | null => {
	if (billingMode === "room_charge") {
		if (!customerSelection?.stayId) return null;
		return { type: "room_charge", stayId: customerSelection.stayId };
	}
	if (billingMode === "walk_in") {
		return { type: "walk_in", paymentMethod: PaymentMethod.CASH };
	}
	if (billingMode === "customer_buy") {
		if (customerSelection?.customerId) {
			return { type: "customer_buy", customerId: customerSelection.customerId, paymentMethod: PaymentMethod.CASH };
		}
		return null;
	}
	return null;
};

export function BillModeSelect({ value = null, onChange, className }: BillModeSelectProps) {
	const [billingMode, setBillingMode] = React.useState<ChargeMode>("room_charge");
	const [customerSelection, setCustomerSelection] = React.useState<CustomerSelection | null>(null);

	// Keep the internal selection state in sync with the externally controlled value.
	React.useEffect(() => {
		if (!value) {
			setBillingMode("room_charge");
			setCustomerSelection(null);
			return;
		}
		switch (value.type) {
			case "walk_in":
				setBillingMode("walk_in");
				setCustomerSelection(null);
				break;
			case "customer_buy":
				setBillingMode("customer_buy");
				if (value.customerId != customerSelection?.customerId) {
					setCustomerSelection(null);
					onChange(null);
				}
				break;
			case "room_charge":
				setBillingMode("room_charge");
				if (value.stayId != customerSelection?.stayId) {
					setCustomerSelection(null);
					onChange(null);
				}
				break;
		}
	}, [value, onChange, customerSelection]);

	const handleBillingModeChange = (next: ChargeMode | null) => {
		if (next === null) return;
		setBillingMode(next);

		const nextBill = toBillMode(next, customerSelection);
		if (nextBill != null) {
			onChange(nextBill);
		} else {
			setCustomerSelection(null);
			onChange(null);
		}
	};

	const handleCustomerSelect = (next: CustomerSelection | null) => {
		setCustomerSelection(next);
		onChange(toBillMode(billingMode, next));
	};

	return (
		<div className={cn("space-y-4", className)}>
			<LabeledSelect
				label="Billing Mode"
				value={billingMode}
				onValueChange={handleBillingModeChange}
				options={billingOptions}
			/>

			{(billingMode === "customer_buy" || billingMode === "room_charge") && (
				<UserSelector
					value={customerSelection}
					onChange={handleCustomerSelect}
					includeRoomSearch={billingMode !== "customer_buy"}
					onlyRoom={billingMode === "room_charge"}
					mode={billingMode === "room_charge" ? "checkout" : "checkin"}
				/>
			)}
		</div>
	);
}
