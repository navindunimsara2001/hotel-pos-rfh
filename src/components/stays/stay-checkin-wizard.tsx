import * as React from "react"
import { useForm, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { actions } from "astro:actions"
import { toast } from "sonner"

import { Button } from "@components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@components/ui/card"
import { Input } from "@components/ui/input"
import { SelectItem } from "@components/ui/select"
import { TextFormField } from "@components/custom/form/text-form-field"
import { NumberFormField } from "@components/custom/form/number-form-field"
import { SelectFormField } from "@components/custom/form/select-form-field"

import { CustomerDto, type CustomerRequest } from "@dto/customer.dto"
import { CustomerType } from "@models/enums"
import type { CustomerDocument } from "@models/customer.model"

import { ArrowLeft, ArrowRight, Plus } from "lucide-react"

type Step = 1 | 2 | 3

export function StayCheckinWizard() {
  const [step, setStep] = React.useState<Step>(1)
  const [mode, setMode] = React.useState<"select" | "create">("select")
  const [customer, setCustomer] = React.useState<CustomerDocument | null>(null)
  const [results, setResults] = React.useState<CustomerDocument[]>([])
  const [query, setQuery] = React.useState("")
  const [searching, setSearching] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)

  /* ---------- Stage 1: customer search ---------- */
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!query.trim()) return

    setSearching(true)
    const result = await actions.getCustomers({
      page: 1,
      limit: 10,
      search: query.trim(),
    })
    setSearching(false)

    if (result.error) {
      toast.error(result.error.message ?? "Customer search failed")
      return
    }
    setResults(result.data?.data ?? [])
  }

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

  /* ---------- Stage 2: customer details / create ---------- */
  const createForm = useForm<CustomerRequest>({
    resolver: zodResolver(CustomerDto),
    values: {
      fullName: "",
      phone: "",
      email: "",
      nicPassport: "",
      nationality: "",
      address: "",
      customerType: CustomerType.WALK_IN,
    },
  })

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

  /* ---------- Stage 3: room entry ---------- */
  // stayRequestDto minus customerId (set from the selected customer).
  // Defined explicitly because zod v4 .omit() infers unknown field types.
  const stayFormSchema = z.object({
    roomNumber: z.string().trim().min(1).max(10),
    roomChargeTotal: z.coerce.number().min(0),
    checkInAt: z.coerce.date().optional(),
    expectedCheckOutDate: z.coerce.date().optional(),
    externalReservationRef: z.string().trim().max(50).optional(),
    notes: z.string().trim().max(500).optional(),
  })

  const stayForm = useForm<z.infer<typeof stayFormSchema>>({
    resolver: zodResolver(stayFormSchema) as Resolver<z.infer<typeof stayFormSchema>>,
    defaultValues: {
      roomNumber: "",
      roomChargeTotal: 0,
      expectedCheckOutDate: undefined as Date | undefined,
      externalReservationRef: "",
      notes: "",
    },
  })

  const handleCheckIn = async (values: z.infer<typeof stayFormSchema>) => {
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
    setStep(1)
    setCustomer(null)
    setResults([])
    setQuery("")
    stayForm.reset()
  }

  const goBack = () => setStep((s) => (s <= 1 ? 1 : (s - 1) as Step))

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Stepper */}
      <div className="flex items-center gap-2 text-sm">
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

      {/* Stage 1 — search for a customer */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Find Customer</CardTitle>
            <CardDescription>Search by name, phone or email</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSearch} className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search customers..."
                  className="flex-1"
                />
                <Button type="submit" disabled={searching}>
                  {searching ? "Searching…" : "Search"}
                </Button>
              </div>

              {results.length > 0 && (
                <section>
                  <h3 className="text-xs font-medium mb-3">Matching customers</h3>
                  <div className="space-y-2">
                    {results.map((c) => (
                      <div
                        key={c._id.toString()}
                        className="flex items-center justify-between p-3 rounded-md border border-input bg-muted/50"
                      >
                        <div>
                          <p className="font-medium">{c.fullName}</p>
                          <p className="text-xs text-muted-foreground">
                            {c.phone} · {c.email}
                          </p>
                        </div>
                        <Button size="sm" onClick={() => pickCustomer(c)}>
                          Select
                        </Button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {query.trim() && results.length === 0 && (
                <p className="text-sm text-muted-foreground">No customers found</p>
              )}

              <Button type="button" variant="outline" onClick={createNew}>
                <Plus className="mr-2 h-4 w-4" /> Create new customer
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Stage 2 — existing customer: show full details */}
      {step === 2 && mode === "select" && customer && (
        <Card>
          <CardHeader>
            <CardTitle>Customer Details</CardTitle>
            <CardDescription>Review the guest before check-in</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Full Name</dt>
              <dd className="font-medium">{customer.fullName}</dd>
              <dt className="text-muted-foreground">Phone</dt>
              <dd>{customer.phone}</dd>
              <dt className="text-muted-foreground">Email</dt>
              <dd>{customer.email}</dd>
              <dt className="text-muted-foreground">NIC / Passport</dt>
              <dd>{customer.nicPassport}</dd>
              <dt className="text-muted-foreground">Nationality</dt>
              <dd>{customer.nationality}</dd>
              <dt className="text-muted-foreground">Address</dt>
              <dd className="col-span-2">{customer.address}</dd>
              <dt className="text-muted-foreground">Type</dt>
              <dd>{customer.customerType}</dd>
            </dl>
          </CardContent>
          <CardFooter>
            <Button type="button" variant="outline" onClick={goBack}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            <Button onClick={() => setStep(3)}>Enter Room</Button>
          </CardFooter>
        </Card>
      )}

      {/* Stage 2 — customer not found: create the customer */}
      {step === 2 && mode === "create" && (
        <Card>
          <CardHeader>
            <CardTitle>Create Customer</CardTitle>
            <CardDescription>Customer not found — enter their details</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={createForm.handleSubmit(handleCreateCustomer)}
              className="space-y-4"
            >
              <TextFormField
                label="Full Name"
                error={createForm.formState.errors.fullName?.message}
                {...createForm.register("fullName")}
              />
              <TextFormField
                label="Phone"
                error={createForm.formState.errors.phone?.message}
                {...createForm.register("phone")}
                placeholder="e.g. +1 234 567 8900"
              />
              <TextFormField
                label="Email"
                error={createForm.formState.errors.email?.message}
                {...createForm.register("email")}
                type="email"
                placeholder="e.g. john@example.com"
              />
              <TextFormField
                label="NIC / Passport"
                error={createForm.formState.errors.nicPassport?.message}
                {...createForm.register("nicPassport")}
              />
              <TextFormField
                label="Nationality"
                error={createForm.formState.errors.nationality?.message}
                {...createForm.register("nationality")}
              />
              <TextFormField
                label="Address"
                error={createForm.formState.errors.address?.message}
                {...createForm.register("address")}
              />
              <SelectFormField
                label="Customer Type"
                error={createForm.formState.errors.customerType?.message}
                value={createForm.watch("customerType") ?? undefined}
                onValueChange={(value) =>
                  createForm.setValue("customerType", value as CustomerType)
                }
                placeholder="Select customer type"
              >
                {Object.values(CustomerType).map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectFormField>
            </form>
          </CardContent>
          <CardFooter>
            <Button type="button" variant="outline" onClick={goBack}>
              Back
            </Button>
            <Button type="submit">Create Customer</Button>
          </CardFooter>
        </Card>
      )}

      {/* Stage 3 — enter the room and check in */}
      {step === 3 && customer && (
        <Card>
          <CardHeader>
            <CardTitle>Enter Room</CardTitle>
            <CardDescription>Check in {customer.fullName}</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={stayForm.handleSubmit(handleCheckIn)}
              className="space-y-4"
            >
              <TextFormField
                label="Room Number"
                error={stayForm.formState.errors.roomNumber?.message}
                {...stayForm.register("roomNumber")}
                placeholder="e.g. 101"
              />
              <NumberFormField
                label="Room Charge Total"
                error={stayForm.formState.errors.roomChargeTotal?.message}
                {...stayForm.register("roomChargeTotal")}
                placeholder="0.00"
              />
              <TextFormField
                label="Expected Check-Out Date"
                error={stayForm.formState.errors.expectedCheckOutDate?.message}
                {...stayForm.register("expectedCheckOutDate")}
                type="date"
              />
              <TextFormField
                label="Reservation Reference"
                error={stayForm.formState.errors.externalReservationRef?.message}
                {...stayForm.register("externalReservationRef")}
                placeholder="Optional"
              />
              <TextFormField
                label="Notes"
                error={stayForm.formState.errors.notes?.message}
                {...stayForm.register("notes")}
                placeholder="Optional"
              />
            </form>
          </CardContent>
          <CardFooter>
            <Button type="button" variant="outline" onClick={goBack}>
              <ArrowLeft className="mr-2 h-4 w-4" /> Back
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Checking in…" : "Check In Guest"}
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  )
}
