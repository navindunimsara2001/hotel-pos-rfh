import { Button } from "@components/ui/button"
import { ArrowLeft } from "lucide-react"
import type { CustomerDocument } from "@models/customer.model"

interface CustomerDetailsStepProps {
  customer: CustomerDocument
  onBack: () => void
  onEnterRoom: () => void
}

export function CustomerDetailsStep({
  customer,
  onBack,
  onEnterRoom,
}: CustomerDetailsStepProps) {
  return (
    <div className="space-y-4">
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
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <Button onClick={onEnterRoom}>Enter Room</Button>
      </div>
    </div>
  )
}
