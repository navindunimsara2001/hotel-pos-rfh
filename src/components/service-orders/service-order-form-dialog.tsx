import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { actions } from "astro:actions"
import { toast } from "sonner"
import { z } from "zod"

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
import { FormMessage } from "@components/ui/form"
import { Plus, Trash2, Loader2, CheckCircle2 } from "lucide-react"
import type { CatalogItemDocument } from "@models/catalog_item.model"
import type { CustomerDocument } from "@models/customer.model"
import type { StayDocument } from "@models/stay.model"
import type { ServiceOrderDocument } from "@models/service_order.model"
import type { Paginated } from "@dto/paginated.dto"
import { StayStatus, Category, BillingMode } from "@models/enums"

const itemSchema = z.object({
  itemId: z.string().min(1, "Item is required"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  discountAmount: z.coerce.number().min(0).default(0),
  notes: z.string().optional(),
})

const createServiceOrderSchema = z.object({
  customerId: z.string().optional(),
  stayId: z.string().optional(),
  billingMode: z.enum(["PAY_NOW", "CHARGE_TO_ROOM"]),
  category: z.enum(["DINING", "TOUR", "MASSAGE"]),
  scheduledStart: z.coerce.date().optional(),
  scheduledEnd: z.coerce.date().optional(),
  guestsCount: z.coerce.number().int().min(1).optional(),
  notes: z.string().max(500).optional(),
  items: z.array(itemSchema).min(1, "An order needs at least one item"),
})
  .refine(
    (data) => data.billingMode !== "CHARGE_TO_ROOM" || !!data.stayId,
    {
      message: "Stay is required when charging to a room",
      path: ["stayId"],
    }
  )

type FormValues = z.infer<typeof createServiceOrderSchema>

type ServiceOrderDialogProps = {
  onComplete: (order: ServiceOrderDocument) => void
}

export function ServiceOrderFormDialog({ onComplete }: ServiceOrderDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  const [customers, setCustomers] = React.useState<Array<{ _id: string; fullName: string }>>([])
  const [stays, setStays] = React.useState<Array<{ _id: string; roomNumber: string; guestName: string }>>([])
  const [catalogItems, setCatalogItems] = React.useState<CatalogItemDocument[]>([])

  const form = useForm<FormValues>({
    resolver: zodResolver(createServiceOrderSchema) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    defaultValues: {
      customerId: "",
      stayId: "",
      billingMode: "PAY_NOW",
      category: "DINING",
      items: [{ itemId: "", quantity: 1, discountAmount: 0, notes: "" }],
    },
  })


  React.useEffect(() => {
    const handler = (_event: Event) => {
      setCustomers([])
      setStays([])
      setCatalogItems([])
      form.reset({
        customerId: "",
        stayId: "",
        billingMode: "PAY_NOW",
        category: "DINING",
        items: [{ itemId: "", quantity: 1, discountAmount: 0, notes: "" }],
      })
      loadCustomers()
      loadStays()
      loadCatalogItems()
      setOpen(true)
    }
    window.addEventListener("open-service-order-dialog", handler)
    return () => window.removeEventListener("open-service-order-dialog", handler)
  }, [])

  const loadCustomers = async () => {
    const result = await actions.getCustomers({ page: 1, limit: 100, search: "" })
    if (result.error) return
    const data = result.data as Paginated<CustomerDocument>
    setCustomers(data.data.map((c) => ({ _id: c._id.toString(), fullName: c.fullName })))
  }

  const loadStays = async () => {
    const result = await actions.getStays({ page: 1, limit: 100, status: StayStatus.CHECKED_IN })
    if (result.error) return
    const data = result.data as Paginated<StayDocument>
    setStays(data.data.map((s) => ({ _id: s._id.toString(), roomNumber: s.roomNumber, guestName: s.guestName })))
  }

  const loadCatalogItems = async () => {
    const result = await actions.getCatalogItems({
      page: 1,
      limit: 100,
      search: "",
      category: form.getValues("category") as Category,
    })
    if (result.error) return
    const data = result.data as Paginated<CatalogItemDocument>
    setCatalogItems(data.data)
  }

  const handleBillingModeChange = (value: string | null) => {
    if (value === null) return
    form.setValue("billingMode", value as "PAY_NOW" | "CHARGE_TO_ROOM")
    if (value !== "CHARGE_TO_ROOM") {
      form.setValue("stayId", "")
    }
  }

  const handleCategoryChange = (value: string | null) => {
    if (value === null) return
    form.setValue("category", value as "DINING" | "TOUR" | "MASSAGE")
    loadCatalogItems()
  }

  const addItem = () => {
    form.setValue("items", [...form.getValues("items"), { itemId: "", quantity: 1, discountAmount: 0, notes: "" }])
  }

  const removeItem = (index: number) => {
    const items = form.getValues("items")
    if (items.length <= 1) return
    items.splice(index, 1)
    form.setValue("items", [...items])
  }

  const handleSubmit = async (values: FormValues) => {
    setSubmitting(true)
    const result = await actions.createServiceOrder({
      ...values,
      customerId: values.customerId || undefined,
      stayId: values.stayId || undefined,
      category: values.category as Category,
      billingMode: values.billingMode as BillingMode,
      items: values.items.map((item) => ({
        itemId: item.itemId,
        quantity: item.quantity,
        discountAmount: item.discountAmount,
        notes: item.notes || undefined,
      })),
    })
    setSubmitting(false)

    if (result.error) {
      toast.error(result.error.message ?? "Failed to create order")
      return
    }

    toast.success("Service order created")
    setOpen(false)
    onComplete(result.data as ServiceOrderDocument)
  }

  const filteredItems = catalogItems.filter((item) =>
    item.name.toLowerCase().includes("")
  )

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl p-0">
        <DialogHeader>
          <DialogTitle>Create Service Order</DialogTitle>
          <DialogDescription>
            Create a dining, tour, or massage order. Choose to charge the
            customer directly or to a room.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit as any) /* eslint-disable-line @typescript-eslint/no-explicit-any */} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Customer</Label>
              <Select
                onValueChange={(value) => form.setValue("customerId", (value === "" || value === null) ? undefined : (value as string))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select customer (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Walk-in (no customer)</SelectItem>
                  {customers.map((c) => (
                    <SelectItem key={c._id} value={c._id}>
                      {c.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Billing Mode</Label>
              <Select
                value={form.getValues("billingMode")}
                onValueChange={handleBillingModeChange}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={form.getValues("billingMode")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PAY_NOW">Pay Now (charge directly)</SelectItem>
                  <SelectItem value="CHARGE_TO_ROOM">Charge to Room</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {form.getValues("billingMode") === "CHARGE_TO_ROOM" && (
              <div className="space-y-2">
                <Label>Stay / Room</Label>
                <Select
                  onValueChange={(value) => form.setValue("stayId", (value === "" || value === null) ? undefined : (value as string))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select stay" />
                  </SelectTrigger>
                  <SelectContent>
                    {stays.map((s) => (
                      <SelectItem key={s._id} value={s._id}>
                        Room {s.roomNumber} - {s.guestName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={form.getValues("category")} onValueChange={handleCategoryChange}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={form.getValues("category")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DINING">Dining</SelectItem>
                  <SelectItem value="TOUR">Tour</SelectItem>
                  <SelectItem value="MASSAGE">Massage</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Items</Label>
            <div className="border rounded-lg p-4 space-y-3">
              {form.getValues("items").map((_item: unknown, index: number) => (
                <div key={`item-${index}`} className="flex items-center gap-3">
                  <div className="flex-1">
                    <Label className="text-xs">Catalog Item</Label>
                    <Select
                      onValueChange={(value) => {
                        const items = form.getValues("items")
                        items[index] = { ...items[index], itemId: (value as string) || "" }
                        form.setValue("items", [...items])
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select item" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Select an item...</SelectItem>
                        {filteredItems.map((i) => {
                          const price = i.price?.toFixed?.(2) ?? "0.00"
                          return (
                            <SelectItem key={i._id.toString()} value={i._id.toString()}>
                              {i.name} - ${price}
                            </SelectItem>
                          )
                        })}
                      </SelectContent>
                    </Select>
                    {form.formState.errors.items?.[index]?.itemId && (
                      <FormMessage>{form.formState.errors.items?.[index]?.itemId?.message}</FormMessage>
                    )}
                  </div>

                  <div className="w-24">
                    <Label className="text-xs">Qty</Label>
                    <Input
                      {...form.register(`items.${index}.quantity`)}
                      type="number"
                      min="1"
                      className="h-8 text-xs"
                    />
                    {form.formState.errors.items?.[index]?.quantity && (
                      <FormMessage>{form.formState.errors.items?.[index]?.quantity?.message}</FormMessage>
                    )}
                  </div>

                  <div className="w-24">
                    <Label className="text-xs">Discount</Label>
                    <Input
                      {...form.register(`items.${index}.discountAmount`)}
                      type="number"
                      min="0"
                      className="h-8 text-xs"
                    />
                  </div>

                  <Button
                    type="button"
                    variant="destructive"
                    size="icon-sm"
                    onClick={() => removeItem(index)}
                    disabled={form.getValues("items").length <= 1}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Notes</Label>
            <Input
              {...form.register("notes")}
              placeholder="Special instructions..."
              className="h-32"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Create Order
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
