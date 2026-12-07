import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { actions } from "astro:actions"
import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog"
import { CustomerDto, type CustomerRequest } from "@dto/customer.dto"
import { CustomerType } from "@models/enums"
import type { CustomerDocument } from "@models/customer.model"

import { ArrowRight } from "lucide-react"

import { CustomerSearchStep } from "./steps/customer-search"
import { CustomerDetailsStep } from "./steps/customer-details"
import { CustomerCreateStep } from "./steps/customer-create"
import { RoomEntryStep } from "./steps/room-entry"

type Step = 1 | 2 | 3

type RoomEntryValues = {
  roomNumber: string
  roomChargeTotal: number
  checkInAt?: Date
  expectedCheckOutDate?: Date
  externalReservationRef?: string
  notes?: string
}

export function StayCheckinDialog() {
  const [open, setOpen] = React.useState(false)
  const [step, setStep] = React.useState<Step>(1)
  const [mode, setMode] = React.useState<"select" | "create">("select")
  const [customer, setCustomer] = React.useState<CustomerDocument | null>(null)
  const [results, setResults] = React.useState<CustomerDocument[]>([])
  const [query, setQuery] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)

  const createForm = useForm<CustomerRequest>({
    resolver: zodResolver(CustomerDto),
    defaultValues: {
      fullName: "",
      phone: "",
      email: "",
      nicPassport: "",
      nationality: "",
      address: "",
      customerType: CustomerType.WALK_IN,
    },
  })

  const stayFormSchema = z.object({
    roomNumber: z.string().trim().min(1).max(10),
    roomChargeTotal: z.coerce.number().min(0),
    checkInAt: z.coerce.date().optional(),
    expectedCheckOutDate: z.coerce.date().optional(),
    externalReservationRef: z.string().trim().max(50).optional(),
    notes: z.string().trim().max(500).optional(),
  })

  const stayForm = useForm<RoomEntryValues>({
    resolver: zodResolver(stayFormSchema),
    defaultValues: {
      roomNumber: "",
      roomChargeTotal: 0,
      expectedCheckOutDate: undefined,
      externalReservationRef: "",
      notes: "",
    },
  })

  const resetWizard = React.useCallback(() => {
    setStep(1)
    setMode("select")
    setCustomer(null)
    setResults([])
    setQuery("")
    setSubmitting(false)
    createForm.reset({
      fullName: "",
      phone: "",
      email: "",
      nicPassport: "",
      nationality: "",
      address: "",
      customerType: CustomerType.WALK_IN,
    })
    stayForm.reset({
      roomNumber: "",
      roomChargeTotal: 0,
      expectedCheckOutDate: undefined,
      externalReservationRef: "",
      notes: "",
    })
  }, [createForm, stayForm])

  React.useEffect(() => {
    const handler = () => {
      resetWizard()
      setOpen(true)
    }
    window.addEventListener("open-checkin-dialog", handler)
    return () => window.removeEventListener("open-checkin-dialog", handler)
  }, [resetWizard])

  const pickCustomer = (c: CustomerDocument) => {
    setCustomer(c)
    setMode("select")
    setStep(2)
  }

  const createNew = () => {
    setCustomer(null)
    setMode("create")
    setStep(2)
  }

  const handleCreateCustomer = async (values: CustomerRequest) => {
    const result = await actions.createCustomer(values)
    if (result.error) {
      toast.error(result.error.message ?? "Failed to create customer")
      return
    }
    toast.success("Customer created")
    setCustomer(result.data)
    setStep(3)
  }

  const handleCheckIn = async (values: RoomEntryValues) => {
    if (!customer) return

    setSubmitting(true)
    const result = await actions.createStay({
      customerId: customer._id.toString(),
      ...values,
    })
    setSubmitting(false)

    if (result.error) {
      toast.error(result.error.message ?? "Check-in failed")
      return
    }
    if (!result.data) {
      toast.error("Check-in failed: customer not found")
      return
    }

    toast.success("Guest checked in successfully")
    resetWizard()
    setOpen(false)
  }

  const goBack = () => setStep((s) => (s <= 1 ? 1 : (s - 1) as Step))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-2xl sm:max-w-2xl p-0">
        <DialogHeader>
          <DialogTitle>Check In Guest</DialogTitle>
          <DialogDescription>
            3-step check-in: find or create a customer, then assign a room.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2 text-sm px-6 pb-4">
          {[1, 2, 3].map((n) => (
            <React.Fragment key={n}>
              <div
                className={[
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
                  step >= n
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-input text-muted-foreground",
                ].join(" ")}
              >
                {n}
              </div>
              {n < 3 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
            </React.Fragment>
          ))}
        </div>

        <div className="p-6">
          {step === 1 && (
            <CustomerSearchStep
              query={query}
              setQuery={setQuery}
              results={results}
              setResults={setResults}
              onCreateNew={createNew}
              onPickCustomer={pickCustomer}
            />
          )}
          {step === 2 && mode === "select" && customer && (
            <CustomerDetailsStep
              customer={customer}
              onBack={goBack}
              onEnterRoom={() => setStep(3)}
            />
          )}
          {step === 2 && mode === "create" && (
            <CustomerCreateStep
              form={createForm}
              onSubmit={handleCreateCustomer}
              onBack={goBack}
            />
          )}
          {step === 3 && customer && (
            <RoomEntryStep
              form={stayForm}
              onSubmit={handleCheckIn}
              onBack={goBack}
              submitting={submitting}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
