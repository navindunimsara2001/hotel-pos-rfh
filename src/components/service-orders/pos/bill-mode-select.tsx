"use client";

import { Label } from "@components/ui/label";
import { Switch } from "@components/ui/switch";
import type { BillMode } from "@dto/service-order.dto";
import { BillingMode } from "@types";
import { cn } from "cn";
import * as React from "react";
import { LabeledSelect } from "../../custom/form/labeled-select";
import { type CustomerSelection, UserSelector } from "../../custom/user-selector";

const billingOptions = [
	{ value: BillingMode.PAY_NOW, label: "Pay Now" },
	{ value: BillingMode.CHARGE_TO_ROOM, label: "Charge to Room" },
];

interface BillModeSelectProps {
	value?: BillMode | null;
	onChange: (value: BillMode | null) => void;
	className?: string;
}

// Derive the exposed BillMode from the current selection dimensions.
// An incomplete selection (e.g. no stay/customer when required) is invalid and
// represented as null.
const toBillMode = (
	billingMode: BillingMode,
	walkIn: boolean,
	customerSelection: CustomerSelection | null,
): BillMode | null => {
	if (billingMode === BillingMode.CHARGE_TO_ROOM) {
		if (!customerSelection?.stayId) return null;
		return { type: "room_charge", stayId: customerSelection.stayId };
	}
	if (billingMode === BillingMode.PAY_NOW) {
		if (walkIn) return { type: "walk_in" };
		if (customerSelection?.customerId) {
			return { type: "customer_buy", customerId: customerSelection.customerId };
		}
		return null;
	}
	return null;
};

export function BillModeSelect({ value = null, onChange, className }: BillModeSelectProps) {
	const [billingMode, setBillingMode] = React.useState<BillingMode>(BillingMode.PAY_NOW);
	const [walkIn, setWalkIn] = React.useState(false);
	const [customerSelection, setCustomerSelection] = React.useState<CustomerSelection | null>(null);

	// Keep the internal selection state in sync with the externally controlled value.
	React.useEffect(() => {
		if (!value) {
			setBillingMode(BillingMode.PAY_NOW);
			setWalkIn(false);
			setCustomerSelection(null);
			return;
		}
		switch (value.type) {
			case "walk_in":
				setBillingMode(BillingMode.PAY_NOW);
				setWalkIn(true);
				setCustomerSelection(null);
				break;
			case "customer_buy":
				setBillingMode(BillingMode.PAY_NOW);
				setWalkIn(false);
				if (value.customerId != customerSelection?.customerId) {
					setCustomerSelection(null);
					onChange(null);
				}
				break;
			case "room_charge":
				setBillingMode(BillingMode.CHARGE_TO_ROOM);
				setWalkIn(false);
				if (value.stayId != customerSelection?.stayId) {
					setCustomerSelection(null);
					onChange(null);
				}
				break;
		}
	}, [value, onChange, customerSelection]);

	const handleBillingModeChange = (next: BillingMode | null) => {
		if (next === null) return;
		setBillingMode(next);
    setWalkIn(false);

    const nextBill = toBillMode(next, false, customerSelection);
    if (nextBill!= null) {
      onChange(nextBill);
    } else {
      setCustomerSelection(null)
      onChange(null);
    }
	};

	const handleCustomerSelect = (next: CustomerSelection | null) => {
		setCustomerSelection(next);
		onChange(toBillMode(billingMode, walkIn, next));
	};

	const handleWalkInChange = (checked: boolean) => {
		setWalkIn(checked);
		const nextSelection = checked ? null : customerSelection;
		setCustomerSelection(nextSelection);
		onChange(toBillMode(billingMode, checked, nextSelection));
	};

	return (
		<div className={cn("space-y-4", className)}>
			<LabeledSelect
				label="Billing Mode"
				value={billingMode}
				onValueChange={handleBillingModeChange}
				options={billingOptions}
			/>

			{billingMode === BillingMode.PAY_NOW ? (
				<div className="flex items-center gap-2">
					<Switch checked={walkIn} onCheckedChange={handleWalkInChange} aria-label="Walk-in customer" />
					<Label htmlFor="walk-in" className="text-sm text-muted-foreground">
						Walk-in (no customer)
					</Label>
				</div>
			) : null}

			{(billingMode === BillingMode.CHARGE_TO_ROOM || (billingMode === BillingMode.PAY_NOW && !walkIn)) && (
				<UserSelector
					value={customerSelection}
					onChange={handleCustomerSelect}
					includeRoomSearch={billingMode !== BillingMode.PAY_NOW}
					onlyRoom={billingMode === BillingMode.CHARGE_TO_ROOM}
					mode={billingMode === BillingMode.CHARGE_TO_ROOM ? "checkout" : "checkin"}
				/>
			)}
		</div>
	);
}
