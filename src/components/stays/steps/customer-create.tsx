import { SelectFormField } from "@components/custom/form/select-form-field";
import { TextFormField } from "@components/custom/form/text-form-field";
import { type CustomerRequest } from "@dto/customer.dto";
import { CustomerType } from "@types";
import { type UseFormReturn } from "react-hook-form";

interface CustomerCreateStepProps {
	form: UseFormReturn<CustomerRequest>;
	onSubmit: (values: CustomerRequest) => void;
	readonly?: boolean;
	overlay?: boolean;
}

export function CustomerCreateStep({ form, onSubmit, readonly, overlay }: CustomerCreateStepProps) {
	const { register, handleSubmit, watch, setValue, formState } = form;

	return (
		<form id="create-form" onSubmit={handleSubmit(onSubmit)} className="relative px-4 py-10">
			{overlay && (
				<div className="absolute inset-0 z-10 flex items-center justify-center border border-dashed bg-background/85">
					<div className="px-6 text-center">
						<p className="text-sm font-medium text-muted-foreground">
							Search for an existing customer or create a new one to begin check-in.
						</p>
					</div>
				</div>
			)}

			<TextFormField
				label="Full Name"
				error={formState.errors.fullName?.message}
				{...register("fullName")}
				disabled={readonly}
				readOnly={readonly}
			/>
			<TextFormField
				label="Phone"
				error={formState.errors.phone?.message}
				{...register("phone")}
				placeholder="e.g. +1 234 567 8900"
				disabled={readonly}
				readOnly={readonly}
			/>
			<TextFormField
				label="Email"
				error={formState.errors.email?.message}
				{...register("email")}
				type="email"
				placeholder="e.g. john@example.com"
				disabled={readonly}
				readOnly={readonly}
			/>
			<TextFormField
				label="NIC / Passport"
				error={formState.errors.nicPassport?.message}
				{...register("nicPassport")}
				disabled={readonly}
				readOnly={readonly}
			/>
			<TextFormField
				label="Nationality"
				error={formState.errors.nationality?.message}
				{...register("nationality")}
				disabled={readonly}
				readOnly={readonly}
			/>
			<TextFormField
				label="Address"
				error={formState.errors.address?.message}
				{...register("address")}
				disabled={readonly}
				readOnly={readonly}
			/>
			<SelectFormField
				label="Customer Type"
				error={formState.errors.customerType?.message}
				value={watch("customerType") ?? undefined}
				onValueChange={(value) => setValue("customerType", value as CustomerType)}
				options={Object.values(CustomerType).map((type) => ({ value: type, label: type }))}
				disabled={readonly}
				readOnly={readonly}
			/>
		</form>
	);
}
