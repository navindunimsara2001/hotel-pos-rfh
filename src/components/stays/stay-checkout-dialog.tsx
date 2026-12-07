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
import { FormMessage } from "@components/ui/form"
import { CheckCircle2, Loader2 } from "lucide-react"

const checkoutSchema = z.object({
  serviceChargePercent: z.coerce.number().min(0).max(100).default(0),
  taxPercent: z.coerce.number().min(0).max(100).default(0),
})

type CheckoutDialogProps = {
  onComplete: () => void
}

export function StayCheckoutDialog({ onComplete }: CheckoutDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [stayId, setStayId] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  const form = useForm<{ serviceChargePercent: number; taxPercent: number }>({
    resolver: zodResolver(checkoutSchema) as any, // eslint-disable-line @typescript-eslint/no-explicit-any
    defaultValues: {
      serviceChargePercent: 0,
      taxPercent: 0,
    },
  })

  React.useEffect(() => {
    const handler = (event: Event) => {
      const customEvent = event as CustomEvent<string>
      setStayId(customEvent.detail)
      setOpen(true)
    }
    window.addEventListener("open-checkout-dialog", handler as any) // eslint-disable-line @typescript-eslint/no-explicit-any
    return () => window.removeEventListener("open-checkout-dialog", handler as any) // eslint-disable-line @typescript-eslint/no-explicit-any
  }, [])

  const handleSubmit = async (values: { serviceChargePercent: number; taxPercent: number }) => {
    if (!stayId) return

    setSubmitting(true)
    const result = await actions.checkoutStay({
      stayId,
      serviceChargePercent: values.serviceChargePercent,
      taxPercent: values.taxPercent,
    })
    setSubmitting(false)

    if (result.error) {
      toast.error(result.error.message ?? "Checkout failed")
      return
    }

    toast.success("Stay checked out successfully")
    setOpen(false)
    setStayId(null)
    onComplete()
  }

  if (!stayId) return null

  return (
    <Dialog open={open} onOpenChange={(v) => {
      if (!v) setStayId(null)
      setOpen(v)
    }}>
      <DialogContent className="max-w-md p-0">
        <DialogHeader>
          <DialogTitle>Checkout Stay</DialogTitle>
          <DialogDescription>
            Finalize the bill for this stay, including room charge and all
            unbilled service orders charged to the room.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="p-6 space-y-4">
          <div className="space-y-2">
            <Label>Service Charge (%)</Label>
            <Input
              {...form.register("serviceChargePercent")}
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="0"
            />
            {form.formState.errors.serviceChargePercent && (
                          <FormMessage>{form.formState.errors.serviceChargePercent.message}</FormMessage>
                        )}
          </div>

          <div className="space-y-2">
            <Label>Tax (%)</Label>
            <Input
              {...form.register("taxPercent")}
              type="number"
              min="0"
              max="100"
              step="0.01"
              placeholder="0"
            />
            {form.formState.errors.taxPercent && (
                          <FormMessage>{form.formState.errors.taxPercent.message}</FormMessage>
                        )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false)
                setStayId(null)
              }}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Checking out...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Checkout
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
