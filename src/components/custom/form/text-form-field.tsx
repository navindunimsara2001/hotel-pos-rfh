import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { cn } from "cn";
import * as React from "react";

type TextFormFieldProps = React.ComponentProps<typeof Input> & {
	label: string;
	error?: string | undefined;
	className?: string;
};

export function TextFormField({ label, error, className, ...props }: TextFormFieldProps) {
	return (
		<div className={cn("space-y-2", className)}>
			<Label>{label}</Label>
			<Input {...props} />
			{error && <p className="text-xs text-destructive">{error}</p>}
		</div>
	);
}
