import { actions } from "astro:actions";
import { CheckboxFormField } from "@components/custom/form/checkbox-form-field";
import { IconRangeSelector } from "@components/custom/form/icon-range-selector";
import { ImageFormField } from "@components/custom/form/image-form-field";
import { NumberFormField } from "@components/custom/form/number-form-field";
import { SelectFormField } from "@components/custom/form/select-form-field";
import { TextFormField } from "@components/custom/form/text-form-field";
import { FormDialog } from "@components/custom/form-dialog";
import { useMutation } from "@components/hooks/use-query";
import { SelectItem } from "@components/ui/select";
import { type DishCreateRequest, dishInputSchema } from "@dto/catalog-item.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import type { DishDocument } from "@types";
import { Category, DishType } from "@types";
import { Flame } from "lucide-react";
import * as React from "react";
import { type Resolver, useForm } from "react-hook-form";
import { toast } from "sonner";

type DishFormValues = DishCreateRequest;

interface DishFormProps {
	open: boolean;
	onClose: () => void;
	item?: DishDocument;
}

const defaultDishValues = (item?: DishDocument): DishFormValues => ({
	name: item?.name ?? "",
	description: item?.description ?? "",
	price: item?.price ?? 0,
	image: item?.image ?? "",
	active: item?.active ?? true,
	category: Category.DINING,
	dishType: (item?.dishType as DishType) ?? DishType.MAIN,
	isVegetarian: item?.isVegetarian ?? false,
	spiceLevel: item?.spiceLevel ?? 0,
});

export function DishForm({ open, onClose, item }: DishFormProps) {
	const isEdit = !!item;
	const form = useForm<DishFormValues>({
		resolver: zodResolver(dishInputSchema) as Resolver<DishFormValues>,
		defaultValues: defaultDishValues(item),
	});

	React.useEffect(() => {
		form.reset(defaultDishValues(item));
	}, [item, form]);

	const createDish = useMutation({
		key: "catalog-item",
		mutate: actions.createCatalogItem,
		onSuccess: () => {
			toast.success("Dish created successfully");
			onClose();
		},
		onError: () => {
			toast.error("Failed to create dish");
		},
	});

	const updateDish = useMutation({
		key: "catalog-item",
		mutate: actions.updateCatalogItem,
		onSuccess: () => {
			toast.success("Dish updated successfully");
			onClose();
		},
		onError: () => {
			toast.error("Failed to update dish");
		},
	});

	const onSubmit = async (values: DishFormValues) => {
		try {
			if (isEdit && item) {
				await updateDish({
					id: item._id.toString(),
					...values,
				});
			} else {
				await createDish(values);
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
			what={"Dish"}
			isValid={!!errors}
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
			<SelectFormField
				label="Dish Type"
				error={errors.dishType?.message}
				value={watch("dishType") ?? undefined}
				onValueChange={(v) => form.setValue("dishType", v as DishType)}
				placeholder="Select dish type"
			>
				{Object.values(DishType).map((type) => (
					<SelectItem key={type} value={type}>
						{type}
					</SelectItem>
				))}
			</SelectFormField>
			<CheckboxFormField
				label="Vegetarian"
				error={errors.isVegetarian?.message}
				checked={watch("isVegetarian") === true}
				onCheckedChange={(v) => form.setValue("isVegetarian", v)}
			/>
			<IconRangeSelector
				label="Spice Level (0-5)"
				error={errors.spiceLevel?.message}
				value={watch("spiceLevel") ?? 0}
				onValueChange={(v) => form.setValue("spiceLevel", v)}
				min={0}
				max={5}
				step={1}
				Icon={Flame}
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
