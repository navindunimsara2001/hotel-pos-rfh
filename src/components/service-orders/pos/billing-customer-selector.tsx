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
	value: BillingCustomerSelection;
	onChange: (value: BillingCustomerSelection) => void;
	className?: string;
}

const billingOptions = [
	{ value: BillingMode.PAY_NOW, label: "Pay Now" },
	{ value: BillingMode.CHARGE_TO_ROOM, label: "Charge to Room" },
];

const computeValid = (
	billingMode: BillingMode,
	customerSelection: CustomerSelection | null,
	walkIn: boolean,
): boolean => {
	if (billingMode === BillingMode.CHARGE_TO_ROOM) {
		return !!customerSelection && !!customerSelection.stayId;
	}
	if (billingMode === BillingMode.PAY_NOW) {
		if (walkIn) return true;
		return !!customerSelection && !!customerSelection.customerId;
	}
	return false;
};

export function BillingCustomerSelector({ value, onChange, className }: BillingCustomerSelectorProps) {
	const { billingMode, customerSelection, walkIn } = value;

	const handleBillingModeChange = (next: BillingMode | null) => {
		if (next === null) return;
		const nextCustomerSelection = next !== BillingMode.CHARGE_TO_ROOM ? null : customerSelection;
		onChange({
			...value,
			billingMode: next,
			customerSelection: nextCustomerSelection,
			valid: computeValid(next, nextCustomerSelection, walkIn),
		});
	};

	const handleCustomerSelect = (next: CustomerSelection | null) => {
		onChange({
			...value,
			customerSelection: next,
			valid: computeValid(billingMode, next, walkIn),
		});
	};

	const handleWalkInChange = (checked: boolean) => {
		onChange({
			...value,
			walkIn: checked,
			valid: computeValid(billingMode, customerSelection, checked),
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
				<UserSelector value={customerSelection} onChange={handleCustomerSelect} />
			)}
		</div>
	);
}
