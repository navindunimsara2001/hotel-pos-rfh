import { type UseFormReturn } from "react-hook-form"
import { Button } from "@components/ui/button"
import { ArrowLeft } from "lucide-react"
import { TextFormField } from "@components/custom/form/text-form-field"
import { NumberFormField } from "@components/custom/form/number-form-field"

type RoomEntryValues = {
  roomNumber: string
  roomChargeTotal: number
  checkInAt?: Date
  expectedCheckOutDate?: Date
  externalReservationRef?: string
  notes?: string
}

interface RoomEntryStepProps {
  form: UseFormReturn<RoomEntryValues>
  onSubmit: (values: RoomEntryValues) => void
  onBack: () => void
  submitting: boolean
}

export function RoomEntryStep({
  form,
  onSubmit,
  onBack,
  submitting,
}: RoomEntryStepProps) {
  const { register, handleSubmit, formState } = form

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <TextFormField
        label="Room Number"
        error={formState.errors.roomNumber?.message}
        {...register("roomNumber")}
        placeholder="e.g. 101"
      />
      <NumberFormField
        label="Room Charge Total"
        error={formState.errors.roomChargeTotal?.message}
        {...register("roomChargeTotal")}
        placeholder="0.00"
      />
      <TextFormField
        label="Expected Check-Out Date"
        error={formState.errors.expectedCheckOutDate?.message}
        {...register("expectedCheckOutDate")}
        type="date"
      />
      <TextFormField
        label="Reservation Reference"
        error={formState.errors.externalReservationRef?.message}
        {...register("externalReservationRef")}
        placeholder="Optional"
      />
      <TextFormField
        label="Notes"
        error={formState.errors.notes?.message}
        {...register("notes")}
        placeholder="Optional"
      />
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Checking in…" : "Check In Guest"}
        </Button>
      </div>
    </form>
  )
}
