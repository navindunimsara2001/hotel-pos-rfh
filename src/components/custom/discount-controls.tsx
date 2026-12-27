"use client";

import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@components/ui/select";
import { resolveLineDiscount } from "@lib/discount";
import { DiscountType } from "@types";

const TYPE_OPTIONS = [
	{ value: DiscountType.AMOUNT, label: "Amount (LKR)" },
	{ value: DiscountType.PERCENT, label: "Percent (%)" },
];

export const formatMoney = (value: number): string =>
	new Intl.NumberFormat("en-US", { style: "currency", currency: "LKR" }).format(value);

interface DiscountControlsProps {
	label?: string;
	type: DiscountType;
	value: number;
	/** Gross line amount before discount (quantity * unitPrice). */
	gross: number;
	onTypeChange: (type: DiscountType) => void;
	onValueChange: (value: number) => void;
	className?: string;
	/** Hide the inline amount preview when the parent already displays the discount summary. */
	showPreview?: boolean;
}

export function DiscountControls({
	label,
	type,
	value,
	gross,
	onTypeChange,
	onValueChange,
	className,
	showPreview = true,
}: DiscountControlsProps) {
	const isPercent = type === DiscountType.PERCENT;
	const resolved = resolveLineDiscount(gross, 1, { discountType: type, discountValue: value });
	const max = isPercent ? 100 : gross;

	return (
		<div className={className}>
			{label ? <Label className="mb-1.5 block text-xs text-muted-foreground">{label}</Label> : null}
			<div className="flex flex-wrap items-center gap-1.5">
				<Select value={type} onValueChange={(v) => onTypeChange(v as DiscountType)}>
					<SelectTrigger className="w-32" aria-label="Discount type">
						<SelectValue>{isPercent ? "Percent (%)" : "Amount (LKR)"}</SelectValue>
					</SelectTrigger>
					<SelectContent>
						{TYPE_OPTIONS.map((option) => (
							<SelectItem key={option.value} value={option.value}>
								{option.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<Input
					type="number"
					min="0"
					max={max}
					step={isPercent ? "1" : "0.01"}
					value={value === 0 ? "" : value}
					placeholder={isPercent ? "0%" : "0.00"}
					aria-label="Discount value"
					onChange={(event) => onValueChange(Math.min(max, Math.max(0, Number(event.target.value) || 0)))}
					className="h-9 w-24 text-sm"
				/>
				{showPreview && resolved.discountAmount > 0 ? (
					<span className="text-xs font-medium text-[var(--teal-ink)]">− {formatMoney(resolved.discountAmount)}</span>
				) : null}
			</div>
		</div>
	);
}
