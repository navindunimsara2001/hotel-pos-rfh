import * as React from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { actions } from "astro:actions";
import { toast } from "sonner";
import { FormDialog } from "@components/custom/form-dialog";
import { TextFormField } from "@components/custom/form/text-form-field";
import { NumberFormField } from "@components/custom/form/number-form-field";
import { CheckboxFormField } from "@components/custom/form/checkbox-form-field";
import { tourInputSchema, type TourCreateRequest } from "@dto/catalog-item.dto";
import { Category } from "@models/enums";
import type { TourDocument } from "@models/catalog_item.model";

type TourFormValues = TourCreateRequest;

interface TourFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  item?: TourDocument;
}

const defaultTourValues = (item?: TourDocument): TourFormValues => ({
  name: item?.name ?? "",
  description: item?.description ?? "",
  price: item?.price ?? 0,
  active: item?.active ?? true,
  category: Category.TOUR,
  durationHours: item?.durationHours ?? 0,
  maxParticipants: item?.maxParticipants ?? undefined,
  pickupIncluded: item?.pickupIncluded ?? false,
  meetingPoint: item?.meetingPoint ?? "",
});

export function TourForm({ open, onClose, onSuccess, item }: TourFormProps) {
  const isEdit = !!item;
  const form = useForm<TourFormValues>({
    resolver: zodResolver(tourInputSchema) as Resolver<TourFormValues>,
    defaultValues: defaultTourValues(item),
  });

  React.useEffect(() => {
    form.reset(defaultTourValues(item));
  }, [item, form]);

  const onSubmit = async (values: TourFormValues) => {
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
        toast.success("Tour updated successfully");
      } else {
        const result = await actions.createCatalogItem(values);
        if (result.error) {
          toast.error(result.error.message);
          return;
        }
        toast.success("Tour created successfully");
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
      onClose={onClose}
      isEdit={isEdit}
      what={"Tour"}
      isValid={!!errors}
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
      <TextFormField
        label="Meeting Point"
        error={errors.meetingPoint?.message}
        {...register("meetingPoint")}
      />
    </FormDialog>
  );
}
