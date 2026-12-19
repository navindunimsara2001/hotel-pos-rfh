import { actions } from "astro:actions";
import { CheckboxFormField } from "@components/custom/form/checkbox-form-field";
import { ImageFormField } from "@components/custom/form/image-form-field";
import { NumberFormField } from "@components/custom/form/number-form-field";
import { TextFormField } from "@components/custom/form/text-form-field";
import { FormDialog } from "@components/custom/form-dialog";
import { useMutation } from "@components/hooks/use-query";
import { type MassageCreateRequest, massageInputSchema } from "@dto/catalog-item.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import type { MassageDocument } from "@types";
import { Category } from "@types";
import * as React from "react";
import { type Resolver, useForm } from "react-hook-form";
import { toast } from "sonner";

type MassageFormValues = MassageCreateRequest;

interface MassageFormProps {
	open: boolean;
	onClose: () => void;
	item?: MassageDocument;
}

const defaultMassageValues = (item?: MassageDocument): MassageFormValues => ({
	name: item?.name ?? "",
	description: item?.description ?? "",
	price: item?.price ?? 0,
	image: item?.image ?? "",
	active: item?.active ?? true,
	category: Category.MASSAGE,
	durationMinutes: item?.durationMinutes ?? 0,
	therapyType: item?.therapyType ?? "",
});

export function MassageForm({ open, onClose, item }: MassageFormProps) {
	const isEdit = !!item;
	const form = useForm<MassageFormValues>({
		resolver: zodResolver(massageInputSchema) as Resolver<MassageFormValues>,
		defaultValues: defaultMassageValues(item),
	});

	React.useEffect(() => {
		form.reset(defaultMassageValues(item));
	}, [item, form]);

	const createMassage = useMutation({
		key: "catalog-item",
		mutate: actions.createCatalogItem,
		onSuccess: () => {
			toast.success("Massage created successfully");
			onClose();
		},
		onError: () => {
			toast.error("Failed to create massage");
		},
	});

	const updateMassage = useMutation({
		key: "catalog-item",
		mutate: actions.updateCatalogItem,
		onSuccess: () => {
			toast.success("Massage updated successfully");
			onClose();
		},
		onError: () => {
			toast.error("Failed to update massage");
		},
	});

	const onSubmit = async (values: MassageFormValues) => {
		try {
			if (isEdit && item) {
				await updateMassage({
					id: item._id.toString(),
					...values,
				});
			} else {
				await createMassage(values);
			}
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
			isValid={!!errors}
			what={"Massage"}
			onSubmit={handleSubmit(onSubmit)}
		>
			<TextFormField label="Name" error={errors.name?.message} {...register("name")} />
			<TextFormField label="Description" error={errors.description?.message} {...register("description")} />
			<NumberFormField label="Price" error={errors.price?.message} {...register("price")} step="0.01" min="0" />
			<CheckboxFormField
				label="Active"
				error={errors.active?.message}
				checked={watch("active") === true}
				onCheckedChange={(v) => form.setValue("active", v)}
			/>
			<NumberFormField
				label="Duration (minutes)"
				error={errors.durationMinutes?.message}
				{...register("durationMinutes")}
				min="1"
			/>
			<TextFormField
				label="Therapy Type"
				error={errors.therapyType?.message}
				{...register("therapyType")}
				placeholder="e.g. Swedish"
			/>
			<ImageFormField
				label="Image"
				error={errors.image?.message}
				value={watch("image") ?? ""}
				onValueChange={(v) => form.setValue("image", v)}
			/>
		</FormDialog>
	);
}
