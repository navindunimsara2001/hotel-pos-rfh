import { actions } from "astro:actions";
import { CheckboxFormField } from "@components/custom/form/checkbox-form-field";
import { SelectFormField } from "@components/custom/form/select-form-field";
import { TextFormField } from "@components/custom/form/text-form-field";
import { FormDialog } from "@components/custom/form-dialog";
import { useMutation } from "@components/hooks/use-query";
import { StaffDto, type StaffRequest } from "@dto/staff.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Staff } from "@types";
import { StaffRole } from "@types";
import { type Resolver, useForm } from "react-hook-form";
import { toast } from "sonner";

interface StaffFormProps {
	open: boolean;
	onClose: () => void;
	staff?: Staff;
}

export function StaffForm({ open, onClose, staff }: StaffFormProps) {
	const isEdit = !!staff;

	const form = useForm<StaffRequest>({
		resolver: zodResolver(StaffDto) as Resolver<StaffRequest>,
		values: {
			fullName: staff?.fullName ?? "",
			email: staff?.email ?? "",
			phone: staff?.phone ?? "",
			role: (staff?.role as StaffRole) ?? StaffRole.STAFF,
			active: staff?.active ?? true,
		},
	});

	const createStaff = useMutation({
		key: "staff",
		mutate: actions.createStaff,
		onSuccess: () => toast.success("Staff member created successfully"),
	});

	const updateStaff = useMutation({
		key: "staff",
		mutate: actions.updateStaff,
		onSuccess: () => toast.success("Staff member updated successfully"),
	});

	const onSubmit = async (values: StaffRequest) => {
		try {
			if (isEdit && staff) {
				await updateStaff({
					id: staff.id,
					...values,
				});
			} else {
				await createStaff(values);
			}

			onClose();
		} catch (_error) {
			toast.error("An unexpected error occurred");
		}
	};

	const {
		register,
		handleSubmit,
		watch,
		formState: { errors },
	} = form;

	return (
		<FormDialog
			open={open}
			onClose={onClose}
			isEdit={isEdit}
			what={"Staff Member"}
			isValid={!!errors}
			onSubmit={handleSubmit(onSubmit)}
		>
			<TextFormField label="Full Name" error={errors.fullName?.message} {...register("fullName")} />
			<TextFormField
				label="Email"
				error={errors.email?.message}
				{...register("email")}
				type="email"
				placeholder="e.g. staff@example.com"
			/>
			<TextFormField
				label="Phone"
				error={errors.phone?.message}
				{...register("phone")}
				placeholder="e.g. +1 234 567 8900"
			/>
			<SelectFormField
				label="Role"
				error={errors.role?.message}
				value={watch("role") ?? undefined}
				onValueChange={(value) => form.setValue("role", value as StaffRole)}
				options={Object.values(StaffRole).map((role) => ({ value: role, label: role }))}
			/>
			<CheckboxFormField
				label="Active"
				error={errors.active?.message}
				checked={watch("active") === true}
				onCheckedChange={(v) => form.setValue("active", v)}
			/>
		</FormDialog>
	);
}
