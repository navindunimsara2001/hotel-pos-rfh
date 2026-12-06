import * as React from "react"
import { actions } from "astro:actions"
import { useToast } from "@components/hooks/use-toast"
import { DataTable } from "@components/data-table"
import { CustomerForm } from "./customer-form"
import type { CustomerDocument } from "@models/customer.model"
import type { Paginated, ListCustomersParams } from "@actions/customers"
import type { PaginationParams } from "@dto/paginated.dto"
import { DeleteIcon, Edit3Icon } from "lucide-react"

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
  const { toast } = useToast()

  const [openAdd, setOpenAdd] = React.useState(false)
  const [openEdit, setOpenEdit] = React.useState(false)
  const [editingCustomer, setEditingCustomer] = React.useState<
    CustomerDocument | undefined
  >(undefined)

  // Forces the DataTable to re-run its loader after a mutation.
  const [reloadKey, setReloadKey] = React.useState(0)

  const loader = React.useCallback(
    async (params: PaginationParams): Promise<Paginated<CustomerDocument>> => {
      const result = await actions.getCustomers(params as ListCustomersParams)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error.message,
          type: "error",
        })
        return { data: [], total: 0, page: 1, limit: 10, totalPages: 0 }
      }
      return result.data as Paginated<CustomerDocument>
    },
    [toast],
  )

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this customer?")) return

    const formData = new FormData()
    formData.append("id", id)

    const result = await actions.deleteCustomer(formData)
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
      description: "Customer deleted successfully",
      type: "success",
    })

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
      icon: (
        <Edit3Icon/>
      ),
      variant: "outline" as const,
      onClick: (row: CustomerDocument) => {
        setEditingCustomer(row)
        setOpenEdit(true)
      },
    },
    {
      label: "Delete",
      icon: (
       <DeleteIcon/>
      ),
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
        columns={CUSTOMER_COLUMNS as unknown as React.ComponentProps<typeof DataTable<CustomerDocument>>["columns"]}
        initialData={initialData}
        initialTotal={initialTotal}
        loader={loader}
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
