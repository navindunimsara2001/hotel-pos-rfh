import { actions } from "astro:actions";
import { CheckboxFormField } from "@components/custom/form/checkbox-form-field";
import { ImageFormField } from "@components/custom/form/image-form-field";
import { NumberFormField } from "@components/custom/form/number-form-field";
import { TextFormField } from "@components/custom/form/text-form-field";
import { FormDialog } from "@components/custom/form-dialog";
import { useMutation } from "@components/hooks/use-query";
import { type TourCreateRequest, tourInputSchema } from "@dto/catalog-item.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import type { TourDocument } from "@types";
import { Category } from "@types";
import * as React from "react";
import { type Resolver, useForm } from "react-hook-form";
import { toast } from "sonner";

type TourFormValues = TourCreateRequest;

interface TourFormProps {
	open: boolean;
	onClose: () => void;
	item?: TourDocument;
}

const defaultTourValues = (item?: TourDocument): TourFormValues => ({
	name: item?.name ?? "",
	description: item?.description ?? "",
	price: item?.price ?? 0,
	image: item?.image ?? "",
	active: item?.active ?? true,
	category: Category.TOUR,
	durationHours: item?.durationHours ?? 0,
	maxParticipants: item?.maxParticipants ?? undefined,
	pickupIncluded: item?.pickupIncluded ?? false,
	meetingPoint: item?.meetingPoint ?? "",
});

export function TourForm({ open, onClose, item }: TourFormProps) {
	const isEdit = !!item;
	const form = useForm<TourFormValues>({
		resolver: zodResolver(tourInputSchema) as Resolver<TourFormValues>,
		defaultValues: defaultTourValues(item),
	});

	React.useEffect(() => {
		form.reset(defaultTourValues(item));
	}, [item, form]);

	const createTour = useMutation({
		key: "catalog-item",
		mutate: actions.createCatalogItem,
		onSuccess: () => {
			toast.success("Tour created successfully");
			onClose();
		},
		onError: () => {
			toast.error("Failed to create tour");
		},
	});

	const updateTour = useMutation({
		key: "catalog-item",
		mutate: actions.updateCatalogItem,
		onSuccess: () => {
			toast.success("Tour updated successfully");
			onClose();
		},
		onError: () => {
			toast.error("Failed to update tour");
		},
	});

	const onSubmit = async (values: TourFormValues) => {
		try {
			if (isEdit && item) {
				await updateTour({
					id: item._id.toString(),
					...values,
				});
			} else {
				await createTour(values);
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
			what={"Tour"}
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
				label="Duration (hours)"
				error={errors.durationHours?.message}
				{...register("durationHours")}
				step="0.5"
				min="0"
			/>
			<NumberFormField
				label="Max Participants"
				error={errors.maxParticipants?.message}
				{...register("maxParticipants")}
				min="1"
			/>
			<CheckboxFormField
				label="Pickup Included"
				error={errors.pickupIncluded?.message}
				checked={watch("pickupIncluded") === true}
				onCheckedChange={(v) => form.setValue("pickupIncluded", v)}
			/>
			<TextFormField label="Meeting Point" error={errors.meetingPoint?.message} {...register("meetingPoint")} />
			<ImageFormField
				label="Image"
				error={errors.image?.message}
				value={watch("image") ?? ""}
				onValueChange={(v) => form.setValue("image", v)}
			/>
		</FormDialog>
	);
}
