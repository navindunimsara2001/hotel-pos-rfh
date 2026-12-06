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
import { tourInputSchema, type TourCreateRequest } from "@dto/catalog-item.dto"
import { Category } from "@models/enums"
import type { TourDocument } from "@models/catalog_item.model"

type TourFormValues = TourCreateRequest

interface TourFormProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  item?: TourDocument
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
})

export function TourForm({ open, onClose, onSuccess, item }: TourFormProps) {
  const { toast } = useToast()
  const isEdit = !!item
  const form = useForm<TourFormValues>({
    resolver: zodResolver(tourInputSchema) as Resolver<TourFormValues>,
    defaultValues: defaultTourValues(item),
  })

  React.useEffect(() => {
    form.reset(defaultTourValues(item))
  }, [item, form])

  const onSubmit = async (values: TourFormValues) => {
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
          description: "Tour updated successfully",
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
          description: "Tour created successfully",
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
            <DialogTitle>{isEdit ? "Edit Tour" : "Add Tour"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update the tour details below."
                : "Enter the tour details below."}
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
              <Label>Duration (hours)</Label>
              <Input {...register("durationHours")} type="number" step="0.5" min="0" />
              {errors.durationHours && (
                <p className="text-xs text-destructive">{errors.durationHours.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Max Participants</Label>
              <Input {...register("maxParticipants")} type="number" min="1" />
              {errors.maxParticipants && (
                <p className="text-xs text-destructive">{errors.maxParticipants.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Pickup Included</Label>
              <Select
                value={String(watch("pickupIncluded"))}
                onValueChange={(v) => form.setValue("pickupIncluded", v === "true")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pickup included" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Yes</SelectItem>
                  <SelectItem value="false">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Meeting Point</Label>
              <Input {...register("meetingPoint")} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {isEdit ? "Save Changes" : "Create Tour"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
