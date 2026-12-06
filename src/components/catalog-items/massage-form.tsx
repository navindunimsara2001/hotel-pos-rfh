import * as React from "react"
import { useForm, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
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
import { massageInputSchema, type MassageCreateRequest } from "@dto/catalog-item.dto"
import { Category } from "@models/enums"
import type { MassageDocument } from "@models/catalog_item.model"

type MassageFormValues = MassageCreateRequest

interface MassageFormProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  item?: MassageDocument
}

const defaultMassageValues = (item?: MassageDocument): MassageFormValues => ({
  name: item?.name ?? "",
  description: item?.description ?? "",
  price: item?.price ?? 0,
  active: item?.active ?? true,
  category: Category.MASSAGE,
  durationMinutes: item?.durationMinutes ?? 0,
  therapyType: item?.therapyType ?? "",
})

export function MassageForm({ open, onClose, onSuccess, item }: MassageFormProps) {
  const { toast } = useToast()
  const isEdit = !!item
  const form = useForm<MassageFormValues>({
    resolver: zodResolver(massageInputSchema) as Resolver<MassageFormValues>,
    defaultValues: defaultMassageValues(item),
  })

  React.useEffect(() => {
    form.reset(defaultMassageValues(item))
  }, [item, form])

  const onSubmit = async (values: MassageFormValues) => {
    try {
      if (isEdit && item) {
        const result = await actions.updateCatalogItem({
          id: item._id.toString(),
          ...values,
        })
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
          description: "Massage updated successfully",
          type: "success",
        })
      } else {
        const result = await actions.createCatalogItem(values)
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
          description: "Massage created successfully",
          type: "success",
        })
      }

      onSuccess()
      onClose()
    } catch (_error) {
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
            <DialogTitle>{isEdit ? "Edit Massage" : "Add Massage"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update the massage details below."
                : "Enter the massage details below."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input {...register("name")} />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Input {...register("description")} />
            </div>
            <div className="space-y-2">
              <Label>Price</Label>
              <Input {...register("price")} type="number" step="0.01" min="0" />
              {errors.price && (
                <p className="text-xs text-destructive">{errors.price.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Active</Label>
              <Select
                value={String(watch("active"))}
                onValueChange={(v) => form.setValue("active", v === "true")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Active" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Yes</SelectItem>
                  <SelectItem value="false">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Duration (minutes)</Label>
              <Input {...register("durationMinutes")} type="number" min="1" />
              {errors.durationMinutes && (
                <p className="text-xs text-destructive">{errors.durationMinutes.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Therapy Type</Label>
              <Input {...register("therapyType")} placeholder="e.g. Swedish" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {isEdit ? "Save Changes" : "Create Massage"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
