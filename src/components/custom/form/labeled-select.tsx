import { Label } from "@components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@components/ui/select";
import { cn } from "cn";
import * as React from "react";

interface LabeledSelectOption<T> {
	value: T;
	label: string;
}

type LabeledSelectBaseProps<T> = Omit<React.ComponentProps<typeof Select>, "onValueChange"> & {
	label: string;
	error?: string | undefined;
	className?: string;
	value: T;
	onValueChange: (v: T) => void;
	options?: LabeledSelectOption<T>[];
	children?: React.ReactNode;
};

export function LabeledSelect<T extends string | number>({
	label,
	error,
	className,
	value,
	onValueChange,
	options,
	children,
	...props
}: LabeledSelectBaseProps<T>) {
	const selectedLabel = options?.find((o) => o.value === value)?.label ?? (children ? String(value) : String(value));

	return (
		<div className={cn("space-y-2", className)}>
			<Label>{label}</Label>
			<Select value={value} onValueChange={(v) => onValueChange(v as T)} {...props}>
				<SelectTrigger className="w-full">
					<SelectValue>{selectedLabel}</SelectValue>
				</SelectTrigger>
				<SelectContent>
					{options
						? options.map((option) => (
								<SelectItem key={String(option.value)} value={option.value}>
									{option.label}
								</SelectItem>
							))
						: children}
				</SelectContent>
			</Select>
			{error && <p className="text-xs text-destructive">{error}</p>}
		</div>
	);
}
