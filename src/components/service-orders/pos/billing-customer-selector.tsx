"use client";

import { Label } from "@components/ui/label";
import { Switch } from "@components/ui/switch";
import { BillingMode } from "@types";
import { cn } from "cn";
import { LabeledSelect } from "../../custom/form/labeled-select";
import { type CustomerSelection, UserSelector } from "../../custom/user-selector";

export interface BillingCustomerSelection {
	billingMode: BillingMode;
	customerSelection: CustomerSelection | null;
	walkIn: boolean;
	valid: boolean;
}

interface BillingCustomerSelectorProps {
	value?: BillingCustomerSelection;
	onChange: (value: BillingCustomerSelection) => void;
	className?: string;
}

const billingOptions = [
	{ value: BillingMode.PAY_NOW, label: "Pay Now" },
	{ value: BillingMode.CHARGE_TO_ROOM, label: "Charge to Room" },
];

const computeValid = (v: Omit<BillingCustomerSelection, "valid">): boolean => {
	if (v.billingMode === BillingMode.CHARGE_TO_ROOM) {
		return !!v.customerSelection && !!v.customerSelection.stayId;
	}
	if (v.billingMode === BillingMode.PAY_NOW) {
		if (v.walkIn) return true;
		return !!v.customerSelection && !!v.customerSelection.customerId;
	}
	return false;
};

export function BillingCustomerSelector({
	value = {
		billingMode: BillingMode.CHARGE_TO_ROOM,
		customerSelection: null,
		walkIn: false,
		valid: false,
	},
	onChange,
	className,
}: BillingCustomerSelectorProps) {
	const { billingMode, customerSelection, walkIn } = value;

  const update = (v: Omit<BillingCustomerSelection, "valid">) => {
    const valid = computeValid(v);
    console.log("Checking", v, valid);
		onChange({ ...v, valid});
	};

	const handleBillingModeChange = (next: BillingMode | null) => {
		if (next === null) return;
		update({
			walkIn: false,
			billingMode: next,
			customerSelection: null,
		});
	};

	const handleCustomerSelect = (next: CustomerSelection | null) => {
		update({
			...value,
			customerSelection: next,
		});
	};

	const handleWalkInChange = (checked: boolean) => {
		update({
			...value,
			walkIn: checked,
			customerSelection: null,
		});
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
