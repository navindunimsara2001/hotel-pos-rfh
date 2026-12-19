"use client";

import { Button } from "@components/ui/button";
import { Label } from "@components/ui/label";
import { cn } from "cn";
import * as React from "react";

interface IconRangeSelectorProps {
	label: string;
	error?: string | undefined;
	value: number;
	onValueChange: (v: number) => void;
	min?: number;
	max?: number;
	step?: number;
	Icon: React.FC<React.SVGProps<SVGSVGElement>>;
	className?: string;
}

export function IconRangeSelector({
	label,
	error,
	value,
	onValueChange,
	min = 0,
	max = 5,
	Icon: IconComponent,
	className,
}: IconRangeSelectorProps) {
	const steps = React.useMemo(() => {
		const values: number[] = [];
		for (let v = min; v <= max; v += 1) {
			values.push(Math.round(v * 10) / 10);
		}
		return values;
	}, [min, max]);

	const isSelected = (stepValue: number) => stepValue <= value + 1e-9;

	return (
		<div className={cn("space-y-2", className)}>
			<Label>{label}</Label>
			<div className="flex items-center gap-1">
				{steps.map((stepValue) => (
					<Button
						key={stepValue}
						type="button"
						variant={isSelected(stepValue) ? "destructive" : "outline"}
						size="icon-sm"
						onClick={() => onValueChange(stepValue)}
						aria-label={`${label} ${stepValue}`}
						aria-pressed={isSelected(stepValue)}
					>
						<IconComponent />
					</Button>
				))}
			</div>
			{error && <p className="text-xs text-destructive">{error}</p>}
		</div>
	);
}
