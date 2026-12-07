import * as React from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { actions } from "astro:actions";
import { toast } from "sonner";
import { FormDialog } from "@components/custom/form-dialog";
import { TextFormField } from "@components/custom/form/text-form-field";
import { NumberFormField } from "@components/custom/form/number-form-field";
import { SelectFormField } from "@components/custom/form/select-form-field";
import { CheckboxFormField } from "@components/custom/form/checkbox-form-field";
import { SelectItem } from "@components/ui/select";
import { dishInputSchema, type DishCreateRequest } from "@dto/catalog-item.dto";
import { Category, DishType } from "@models/enums";
import type { DishDocument } from "@models/catalog_item.model";

type DishFormValues = DishCreateRequest;

interface DishFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  item?: DishDocument;
}

const defaultDishValues = (item?: DishDocument): DishFormValues => ({
  name: item?.name ?? "",
  description: item?.description ?? "",
  price: item?.price ?? 0,
  active: item?.active ?? true,
  category: Category.DINING,
  dishType: (item?.dishType as DishType) ?? DishType.MAIN,
  isVegetarian: item?.isVegetarian ?? false,
  spiceLevel: item?.spiceLevel ?? 0,
  prepTimeMinutes: item?.prepTimeMinutes ?? 0,
});

export function DishForm({ open, onClose, onSuccess, item }: DishFormProps) {
  const isEdit = !!item;
  const form = useForm<DishFormValues>({
    resolver: zodResolver(dishInputSchema) as Resolver<DishFormValues>,
    defaultValues: defaultDishValues(item),
  });

  React.useEffect(() => {
    form.reset(defaultDishValues(item));
  }, [item, form]);

  const onSubmit = async (values: DishFormValues) => {
    try {
      if (isEdit && item) {
        const result = await actions.updateCatalogItem({
          id: item._id.toString(),
          ...values,
        });
        if (result.error) {
          toast.error(result.error.message);
          return;
        }
        toast.success("Dish updated successfully");
      } else {
        const result = await actions.createCatalogItem(values);
        if (result.error) {
          toast.error(result.error.message);
          return;
        }
        toast.success("Dish created successfully");
      }

      onSuccess();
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

  console.log(errors);

  return (
    <FormDialog
      open={open}
      isEdit={isEdit}
      what={"Dish"}
      isValid={!!errors}
      onSubmit={handleSubmit(onSubmit)}
      onClose={onClose}
    >
      <TextFormField
        label="Name"
        error={errors.name?.message}
        {...register("name")}
      />
      <TextFormField
        label="Description"
        error={errors.description?.message}
        {...register("description")}
      />
      <NumberFormField
        label="Price"
        error={errors.price?.message}
        {...register("price")}
        step="0.01"
        min="0"
      />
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
      <NumberFormField
        label="Spice Level (0-5)"
        error={errors.spiceLevel?.message}
        {...register("spiceLevel")}
        min="0"
        max="5"
      />
      <NumberFormField
        label="Prep Time (minutes)"
        error={errors.prepTimeMinutes?.message}
        {...register("prepTimeMinutes")}
        min="0"
      />
    </FormDialog>
  );
}
