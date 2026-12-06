import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { actions } from "astro:actions"
import { toast } from "sonner"
import { FormDialog } from "@components/custom/form-dialog"
import { TextFormField } from "@components/custom/form/text-form-field"
import { SelectFormField } from "@components/custom/form/select-form-field"
import { SelectItem } from "@components/ui/select"
import { CustomerType } from "@models/enums"
import type { CustomerDocument } from "@models/customer.model"

const customerFormSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  nicPassport: z.string().optional(),
  nationality: z.string().optional(),
  address: z.string().optional(),
  customerType: z.nativeEnum(CustomerType),
})

type CustomerFormValues = z.infer<typeof customerFormSchema>

interface CustomerFormProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  customer?: CustomerDocument
}

export function CustomerForm({
  open,
  onClose,
  onSuccess,
  customer,
}: CustomerFormProps) {
  const isEdit = !!customer

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    values: {
      fullName: customer?.fullName ?? "",
      phone: customer?.phone ?? "",
      email: customer?.email ?? "",
      nicPassport: customer?.nicPassport ?? "",
      nationality: customer?.nationality ?? "",
      address: customer?.address ?? "",
      customerType: (customer?.customerType as CustomerType) ?? CustomerType.WALK_IN,
    },
  })

  const onSubmit = async (values: CustomerFormValues) => {
    try {
      if (isEdit && customer) {
        const result = await actions.updateCustomer({id: customer._id.toString(), ...values})
        if (result.error) {
          toast.error(result.error.message)
          return
        }
        toast.success("Customer updated successfully")
      } else {
        const result = await actions.createCustomer(values)
        if (result.error) {
          toast.error(result.error.message)
          return
        }
        toast.success("Customer created successfully")
      }

      onSuccess()
      onClose()
    } catch (_error) {
      toast.error("An unexpected error occurred")
    }
  }

  const { register, handleSubmit, watch, formState: { errors } } = form

  return (
    <FormDialog
      open={open}
      onClose={onClose}
      isEdit={isEdit}
      what={"Customer"}
      isValid={!!errors}
      onSubmit={handleSubmit(onSubmit)}
    >
        <TextFormField
          label="Full Name"
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <TextFormField
          label="Phone"
          error={errors.phone?.message}
          {...register("phone")}
          placeholder="e.g. +1 234 567 8900"
        />
        <TextFormField
          label="Email"
          error={errors.email?.message}
          {...register("email")}
          type="email"
          placeholder="e.g. john@example.com"
        />
        <TextFormField
          label="NIC / Passport"
          error={errors.nicPassport?.message}
          {...register("nicPassport")}
        />
        <TextFormField
          label="Nationality"
          error={errors.nationality?.message}
          {...register("nationality")}
        />
        <TextFormField
          label="Address"
          error={errors.address?.message}
          {...register("address")}
        />
        <SelectFormField
          label="Customer Type"
          error={errors.customerType?.message}
          value={watch("customerType") ?? undefined}
          onValueChange={(value) =>
            form.setValue("customerType", value as CustomerType)
          }
          placeholder="Select customer type"
        >
          {Object.values(CustomerType).map((type) => (
            <SelectItem key={type} value={type}>
              {type}
            </SelectItem>
          ))}
        </SelectFormField>
    </FormDialog>
  )
}
