import * as React from "react"
import { actions } from "astro:actions"
import { toast } from "sonner"
import { DataTable } from "@components/custom/data-table"
import { CustomerForm } from "./customer-form"
import type { CustomerDocument } from "@models/customer.model"
import { DeleteIcon, Edit3Icon } from "lucide-react"
import type { ListCustomersParams } from "@dto/customer.dto"

const CUSTOMER_COLUMNS = [
  {
    key: "fullName" as const,
    header: "Full Name",
    sortable: true,
    cell: (row: CustomerDocument) => row.fullName,
  },
  {
    key: "phone" as const,
    header: "Phone",
    sortable: true,
    cell: (row: CustomerDocument) => row.phone ?? "-",
  },
  {
    key: "email" as const,
    header: "Email",
    sortable: true,
    cell: (row: CustomerDocument) => row.email ?? "-",
  },
  {
    key: "customerType" as const,
    header: "Type",
    sortable: true,
    cell: (row: CustomerDocument) => row.customerType,
  },
  {
    key: "createdAt" as const,
    header: "Created",
    sortable: true,
    cell: (row: CustomerDocument) =>
      new Date(row.createdAt).toLocaleDateString(),
  },
]

interface CustomerTableProps {
  initialData: CustomerDocument[]
  initialTotal: number
}

export function CustomerTable({ initialData, initialTotal }: CustomerTableProps) {
  const [openAdd, setOpenAdd] = React.useState(false)
  const [openEdit, setOpenEdit] = React.useState(false)
  const [editingCustomer, setEditingCustomer] = React.useState<
    CustomerDocument | undefined
  >(undefined)

  // Forces the DataTable to re-run its loader after a mutation.
  const [reloadKey, setReloadKey] = React.useState(0)

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) return

    const result = await actions.deleteCustomer({id: id})
    if (result.error) {
      toast.error(result.error.message)
      return
    }

    toast.success("Customer deleted successfully")

    setReloadKey((prev) => prev + 1)
  }

  const handleAddSuccess = () => {
    setOpenAdd(false)
    setReloadKey((prev) => prev + 1)
  }

  const handleEditSuccess = () => {
    setOpenEdit(false)
    setEditingCustomer(undefined)
    setReloadKey((prev) => prev + 1)
  }

  const rowActions = [
    {
      label: "Edit",
      icon: Edit3Icon,
      variant: "outline" as const,
      onClick: (row: CustomerDocument) => {
        setEditingCustomer(row)
        setOpenEdit(true)
      },
    },
    {
      label: "Delete",
      icon: DeleteIcon,
      variant: "destructive" as const,
      onClick: (row: CustomerDocument) => handleDelete(row._id.toString()),
    },
  ]

  return (
    <div className="space-y-4">
      <CustomerForm
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        onSuccess={handleAddSuccess}
      />

      <CustomerForm
        open={openEdit}
        onClose={() => setOpenEdit(false)}
        onSuccess={handleEditSuccess}
        customer={editingCustomer}
      />

      <DataTable
        columns={CUSTOMER_COLUMNS}
        initialData={initialData}
        initialTotal={initialTotal}
        loader={(v: ListCustomersParams)=> actions.getCustomers(v)}
        reloadKey={reloadKey}
        rowActions={rowActions}
        addAction={{
          label: "Add Customer",
          onAdd: () => setOpenAdd(true),
        }}
      />
    </div>
  )
}
