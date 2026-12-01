import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { actions } from "astro:actions"
import { useToast } from "@components/hooks/use-toast"
import { Toaster } from "@components/ui/sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog"
import { Button } from "@components/ui/button"
import { Input } from "@components/ui/input"
import { Label } from "@components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select"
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
  const { toast } = useToast()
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
      const formData = new FormData()
      formData.append("fullName", values.fullName)
      formData.append("phone", values.phone ?? "")
      formData.append("email", values.email ?? "")
      formData.append("nicPassport", values.nicPassport ?? "")
      formData.append("nationality", values.nationality ?? "")
      formData.append("address", values.address ?? "")
      formData.append("customerType", values.customerType)

      if (isEdit && customer) {
        formData.append("id", customer._id.toString())

        const result = await actions.updateCustomer(formData)
        if (result.error) {
          toast({
            title: "Error",
            description: result.error.message,
            type: "error",
          })
          return
        }
        toast({
          title: "Success",
          description: "Customer updated successfully",
          type: "success",
        })
      } else {
        const result = await actions.createCustomer(formData)
        if (result.error) {
          toast({
            title: "Error",
            description: result.error.message,
            type: "error",
          })
          return
        }
        toast({
          title: "Success",
          description: "Customer created successfully",
          type: "success",
        })
      }

      onSuccess()
      onClose()
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        type: "error",
      })
    }
  }

  const { register, handleSubmit, watch, formState: { errors } } = form

  return (
    <>
      <Toaster />
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isEdit ? "Edit Customer" : "Add Customer"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update the customer's details below."
                : "Enter the customer's details below."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input {...register("fullName")} />
              {errors.fullName && (
                <p className="text-xs text-destructive">{errors.fullName.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input {...register("phone")} placeholder="e.g. +1 234 567 8900" />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input {...register("email")} type="email" placeholder="e.g. john@example.com" />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>NIC / Passport</Label>
              <Input {...register("nicPassport")} />
            </div>
            <div className="space-y-2">
              <Label>Nationality</Label>
              <Input {...register("nationality")} />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input {...register("address")} />
            </div>
            <div className="space-y-2">
              <Label>Customer Type</Label>
              <Select
                value={watch("customerType") ?? undefined}
                onValueChange={(value) => form.setValue("customerType", value as CustomerType)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select customer type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(CustomerType).map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.customerType && (
                <p className="text-xs text-destructive">{errors.customerType.message}</p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {isEdit ? "Save Changes" : "Create Customer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
