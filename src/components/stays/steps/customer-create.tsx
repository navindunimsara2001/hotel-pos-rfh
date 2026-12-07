import { type UseFormReturn } from "react-hook-form"
import { Button } from "@components/ui/button"
import { TextFormField } from "@components/custom/form/text-form-field"
import { SelectFormField } from "@components/custom/form/select-form-field"
import { SelectItem } from "@components/ui/select"
import { type CustomerRequest } from "@dto/customer.dto"
import { CustomerType } from "@models/enums"

interface CustomerCreateStepProps {
  form: UseFormReturn<CustomerRequest>
  onSubmit: (values: CustomerRequest) => void
  onBack: () => void
}

export function CustomerCreateStep({
  form,
  onSubmit,
  onBack,
}: CustomerCreateStepProps) {
  const { register, handleSubmit, watch, setValue, formState } = form

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <TextFormField
        label="Full Name"
        error={formState.errors.fullName?.message}
        {...register("fullName")}
      />
      <TextFormField
        label="Phone"
        error={formState.errors.phone?.message}
        {...register("phone")}
        placeholder="e.g. +1 234 567 8900"
      />
      <TextFormField
        label="Email"
        error={formState.errors.email?.message}
        {...register("email")}
        type="email"
        placeholder="e.g. john@example.com"
      />
      <TextFormField
        label="NIC / Passport"
        error={formState.errors.nicPassport?.message}
        {...register("nicPassport")}
      />
      <TextFormField
        label="Nationality"
        error={formState.errors.nationality?.message}
        {...register("nationality")}
      />
      <TextFormField
        label="Address"
        error={formState.errors.address?.message}
        {...register("address")}
      />
      <SelectFormField
        label="Customer Type"
        error={formState.errors.customerType?.message}
        value={watch("customerType") ?? undefined}
        onValueChange={(value) =>
          setValue("customerType", value as CustomerType)
        }
        placeholder="Select customer type"
      >
        {Object.values(CustomerType).map((type) => (
          <SelectItem key={type} value={type}>
            {type}
          </SelectItem>
        ))}
      </SelectFormField>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="submit">Create Customer</Button>
      </div>
    </form>
  )
}
