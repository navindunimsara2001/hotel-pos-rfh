"use client";

import { InputGroup, InputGroupAddon, InputGroupInput } from "@components/ui/input-group";
import { Toggle } from "@components/ui/toggle";
import { ToggleGroup } from "@components/ui/toggle-group";
import { DiscountType } from "@types";
import { resolveLineDiscount } from "@utils";
import { formatMoney } from "@utils/client";

interface DiscountInputProps {
	type: DiscountType;
	value: number;
	gross: number;
	onTypeChange: (type: DiscountType) => void;
	onValueChange: (value: number) => void;
	className?: string;
	showPreview?: boolean;
}

export function DiscountInput({
	type,
	value,
	gross,
	onTypeChange,
	onValueChange,
	className,
	showPreview = true,
}: DiscountInputProps) {
	const isPercent = type === DiscountType.PERCENT;
	const resolved = resolveLineDiscount(gross, 1, { discountType: type, discountValue: value });
	const max = isPercent ? 100 : gross;

	return (
		<div className={className}>
			<div className="flex gap-1"></div>
			<InputGroup>
				<InputGroupInput
					type="number"
					min="0"
					max={max}
					step={isPercent ? "1" : "0.01"}
					value={value === 0 ? "" : value}
					placeholder={isPercent ? "0%" : "0.00"}
					onChange={(event) => onValueChange(Math.min(max, Math.max(0, Number(event.target.value) || 0)))}
				/>
				<InputGroupAddon align="inline-end">{isPercent ? "%" : "LKR"}</InputGroupAddon>
				<InputGroupAddon align="inline-start">
					<ToggleGroup className="gap-0">
						<Toggle
							pressed={type === DiscountType.AMOUNT}
							onPressedChange={(pressed) => {
								if (pressed) onTypeChange(DiscountType.AMOUNT);
							}}
						>
							LKR
						</Toggle>
						<Toggle
							pressed={type === DiscountType.PERCENT}
							onPressedChange={(pressed) => {
								if (pressed) onTypeChange(DiscountType.PERCENT);
							}}
						>
							%
						</Toggle>
					</ToggleGroup>
				</InputGroupAddon>
			</InputGroup>
			{showPreview && resolved.discountAmount > 0 && (
				<span className="text-xs font-medium text-[var(--teal-ink)]">− {formatMoney(resolved.discountAmount)}</span>
			)}
		</div>
	);
}
