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
import { dishInputSchema, type DishCreateRequest } from "@dto/catalog-item.dto"
import { Category, DishType } from "@models/enums"
import type { DishDocument } from "@models/catalog_item.model"

type DishFormValues = DishCreateRequest

interface DishFormProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  item?: DishDocument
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
})

export function DishForm({ open, onClose, onSuccess, item }: DishFormProps) {
  const { toast } = useToast()
  const isEdit = !!item
  const form = useForm<DishFormValues>({
    resolver: zodResolver(dishInputSchema) as Resolver<DishFormValues>,
    defaultValues: defaultDishValues(item),
  })

  React.useEffect(() => {
    form.reset(defaultDishValues(item))
  }, [item, form])

  const onSubmit = async (values: DishFormValues) => {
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
          description: "Dish updated successfully",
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
          description: "Dish created successfully",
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
            <DialogTitle>{isEdit ? "Edit Dish" : "Add Dish"}</DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update the dish details below."
                : "Enter the dish details below."}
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
              <Label>Dish Type</Label>
              <Select
                value={watch("dishType") ?? undefined}
                onValueChange={(v) => form.setValue("dishType", v as DishType)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select dish type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(DishType).map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.dishType && (
                <p className="text-xs text-destructive">{errors.dishType.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Vegetarian</Label>
              <Select
                value={String(watch("isVegetarian"))}
                onValueChange={(v) => form.setValue("isVegetarian", v === "true")}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Vegetarian" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">Yes</SelectItem>
                  <SelectItem value="false">No</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Spice Level (0-5)</Label>
              <Input {...register("spiceLevel")} type="number" min="0" max="5" />
              {errors.spiceLevel && (
                <p className="text-xs text-destructive">{errors.spiceLevel.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Prep Time (minutes)</Label>
              <Input {...register("prepTimeMinutes")} type="number" min="0" />
              {errors.prepTimeMinutes && (
                <p className="text-xs text-destructive">{errors.prepTimeMinutes.message}</p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                {isEdit ? "Save Changes" : "Create Dish"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
