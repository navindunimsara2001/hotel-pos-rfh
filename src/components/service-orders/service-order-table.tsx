import * as React from "react"
import { actions } from "astro:actions"
import { toast } from "sonner"
import { DataTable } from "@components/custom/data-table"
import type { ServiceOrderDocument } from "@models/service_order.model"
import { OrderStatus } from "@models/enums"
import type { ListServiceOrdersParams } from "@dto/service-order.dto"
import { CheckCircle2, Trash2 } from "lucide-react"

const STATUS_VARIANTS: Record<string, string> = {
  [OrderStatus.PENDING]: "border-input/20 bg-input/10 text-muted-foreground",
  [OrderStatus.CONFIRMED]:
    "border-primary/20 bg-primary/10 text-primary-foreground",
  [OrderStatus.IN_PROGRESS]:
    "border-accent/20 bg-accent/10 text-accent-foreground",
  [OrderStatus.COMPLETED]:
    "border-secondary/20 bg-secondary/10 text-secondary-foreground",
  [OrderStatus.CANCELLED]:
    "border-destructive/20 bg-destructive/10 text-destructive",
}

const SERVICE_ORDER_COLUMNS = [
  {
    key: "orderNo",
    header: "Order No.",
    sortable: true,
    cell: (row: ServiceOrderDocument) => row.orderNo,
  },
  {
    key: "category",
    header: "Category",
    sortable: true,
    cell: (row: ServiceOrderDocument) => (
      <span className="text-xs capitalize">{row.category}</span>
    ),
  },
  {
    key: "customerName",
    header: "Customer",
    sortable: true,
    cell: (row: ServiceOrderDocument) => row.customerId?.toString() || "-",
  },
  {
    key: "billingMode",
    header: "Billing",
    sortable: true,
    cell: (row: ServiceOrderDocument) => (
      <span className="text-xs capitalize">{row.billingMode}</span>
    ),
  },
  {
    key: "status",
    header: "Status",
    sortable: true,
    cell: (row: ServiceOrderDocument) => {
      const variant = STATUS_VARIANTS[row.status] || STATUS_VARIANTS[OrderStatus.PENDING]
      return (
        <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${variant}`}>
          {row.status}
        </span>
      )
    },
  },
  {
    key: "total",
    header: "Total",
    sortable: true,
    cell: (row: ServiceOrderDocument) => {
      const total = (row as { total?: number }).total ?? 0
      return total.toFixed(2)
    },
  },
]

interface ServiceOrderTableProps {
  initialData: ServiceOrderDocument[]
  initialTotal: number
  reloadKey?: number
}

export function ServiceOrderTable({
  initialData,
  initialTotal,
  reloadKey = 0,
}: ServiceOrderTableProps) {
  const [tableReloadKey, setTableReloadKey] = React.useState(reloadKey)

  const handleComplete = async (orderId: string) => {
    const result = await actions.completeServiceOrder({ id: orderId })
    if (result.error) {
      toast.error(result.error.message ?? "Failed to complete order")
      return
    }
    toast.success("Order completed")
    setTableReloadKey((k) => k + 1)
  }

  const handleDelete = async (orderId: string) => {
    if (!window.confirm("Delete this order?")) return
    const result = await actions.deleteServiceOrder({ id: orderId })
    if (result.error) {
      toast.error(result.error.message ?? "Failed to delete order")
      return
    }
    toast.success("Order deleted")
    setTableReloadKey((k) => k + 1)
  }

  const rowActions = [
    {
      label: "Complete",
      icon: CheckCircle2,
      variant: "default" as const,
      onClick: (row: ServiceOrderDocument) => {
        if (row.status === OrderStatus.COMPLETED) return
        handleComplete(row._id.toString())
      },
    },
    {
      label: "Delete",
      icon: Trash2,
      variant: "destructive" as const,
      onClick: (row: ServiceOrderDocument) => {
        if (row.billId) {
          toast.error("Cannot delete a billed order")
          return
        }
        handleDelete(row._id.toString())
      },
    },
  ]

  return (
    <div className="space-y-4">
      <DataTable
        columns={SERVICE_ORDER_COLUMNS}
        initialData={initialData}
        initialTotal={initialTotal}
        loader={(v: ListServiceOrdersParams) => actions.getServiceOrders(v)}
        reloadKey={tableReloadKey}
        rowActions={rowActions}
      />
    </div>
  )
}
