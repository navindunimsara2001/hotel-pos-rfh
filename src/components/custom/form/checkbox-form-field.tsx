import { Checkbox } from "@components/ui/checkbox";
import { Label } from "@components/ui/label";
import { cn } from "cn";
import * as React from "react";

type CheckboxFormFieldProps = React.ComponentProps<typeof Checkbox> & {
	label: string;
	error?: string | undefined;
	className?: string;
};

export function CheckboxFormField({
	label,
	error,
	className,
	checked,
	onCheckedChange,
	...props
}: CheckboxFormFieldProps) {
	return (
		<div className={cn("flex items-start gap-2 space-y-2", className)}>
			<Checkbox checked={checked} onCheckedChange={onCheckedChange} {...props} />
			<div>
				<Label className="cursor-pointer text-sm font-medium select-none">{label}</Label>
				{error && <p className="text-xs text-destructive">{error}</p>}
			</div>
		</div>
	);
}
