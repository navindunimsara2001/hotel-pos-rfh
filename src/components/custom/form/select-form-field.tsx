import { LabeledSelect } from "@components/custom/form/labeled-select";
import * as React from "react";

interface SelectFormFieldOption {
	value: string | number;
	label: string;
}

type SelectFormFieldProps = Omit<React.ComponentProps<typeof LabeledSelect>, "label" | "error" | "className"> & {
	label: string;
	error?: string | undefined;
	className?: string;
	placeholder?: string;
	options: SelectFormFieldOption[];
};

export function SelectFormField({ label, error, className, options, ...props }: SelectFormFieldProps) {
	return <LabeledSelect label={label} error={error} className={className} options={options} {...props} />;
}
