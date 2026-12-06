import * as React from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { actions } from "astro:actions";
import { toast } from "sonner";
import { FormDialog } from "@components/custom/form-dialog";
import { TextFormField } from "@components/custom/form/text-form-field";
import { NumberFormField } from "@components/custom/form/number-form-field";
import { CheckboxFormField } from "@components/custom/form/checkbox-form-field";
import {
  massageInputSchema,
  type MassageCreateRequest,
} from "@dto/catalog-item.dto";
import { Category } from "@models/enums";
import type { MassageDocument } from "@models/catalog_item.model";

type MassageFormValues = MassageCreateRequest;

interface MassageFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  item?: MassageDocument;
}

const defaultMassageValues = (item?: MassageDocument): MassageFormValues => ({
  name: item?.name ?? "",
  description: item?.description ?? "",
  price: item?.price ?? 0,
  active: item?.active ?? true,
  category: Category.MASSAGE,
  durationMinutes: item?.durationMinutes ?? 0,
  therapyType: item?.therapyType ?? "",
});

export function MassageForm({
  open,
  onClose,
  onSuccess,
  item,
}: MassageFormProps) {
  const isEdit = !!item;
  const form = useForm<MassageFormValues>({
    resolver: zodResolver(massageInputSchema) as Resolver<MassageFormValues>,
    defaultValues: defaultMassageValues(item),
  });

  React.useEffect(() => {
    form.reset(defaultMassageValues(item));
  }, [item, form]);

  const onSubmit = async (values: MassageFormValues) => {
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
        toast.success("Massage updated successfully");
      } else {
        const result = await actions.createCatalogItem(values);
        if (result.error) {
          toast.error(result.error.message);
          return;
        }
        toast.success("Massage created successfully");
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

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      isEdit={isEdit}
      isValid={!!errors}
      what={"Massage"}
      onSubmit={handleSubmit(onSubmit)}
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
    </FormDialog>
  );
}
