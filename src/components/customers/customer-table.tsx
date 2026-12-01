import * as React from "react"
import { actions } from "astro:actions"
import { useToast } from "@components/hooks/use-toast"
import { DataTable } from "@components/data-table"
import { CustomerForm } from "./customer-form"
import type { CustomerDocument } from "@models/customer.model"
import type { Paginated, ListCustomersParams } from "@actions/customers"
import { DeleteIcon, Edit3Icon } from "lucide-react"

type SortBy = "fullName" | "phone" | "email" | "customerType" | "createdAt" | "updatedAt"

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

  const [data, setData] = React.useState<CustomerDocument[]>(initialData)
  const [totalCount, setTotalCount] = React.useState(initialTotal)
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [sortBy, setSortBy] = React.useState<SortBy>("fullName")
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("asc")
  const [search, setSearch] = React.useState("")

  const [openAdd, setOpenAdd] = React.useState(false)
  const [openEdit, setOpenEdit] = React.useState(false)
  const [editingCustomer, setEditingCustomer] = React.useState<CustomerDocument | undefined>(undefined)

  const debounceTimer = React.useRef<NodeJS.Timeout | null>(null)

  const fetchCustomers = async (params: ListCustomersParams) => {
    const result = await actions.getCustomers(params)
    if (result.error) {
      toast({
        title: "Error",
        description: result.error.message,
        type: "error",
      })
      return
    }
    const paginated = result.data as Paginated<CustomerDocument>
    setData(paginated.data)
    setTotalCount(paginated.total)
  }

  React.useEffect(() => {
    fetchCustomers({ page, limit: pageSize, search, sortBy, sortOrder })
  }, [page, pageSize, sortBy, sortOrder, search])

  React.useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [])

  const handleSearchChange = (value: string) => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      setPage(1)
      setSearch(value)
    }, 300)
  }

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

    // Refresh current page
    fetchCustomers({ page, limit: pageSize, search, sortBy, sortOrder })
  }

  const handleAddSuccess = () => {
    setOpenAdd(false)
    fetchCustomers({ page, limit: pageSize, search, sortBy, sortOrder })
  }

  const handleEditSuccess = () => {
    setOpenEdit(false)
    setEditingCustomer(undefined)
    fetchCustomers({ page, limit: pageSize, search, sortBy, sortOrder })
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
        data={data}
        columns={CUSTOMER_COLUMNS as unknown as React.ComponentProps<typeof DataTable<CustomerDocument>>["columns"]}
        totalCount={totalCount}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onSortChange={((newSortBy: string, newSortOrder: "asc" | "desc") => {
          setSortBy(newSortBy as SortBy)
          setSortOrder(newSortOrder)
          setPage(1)
        }) as (sortBy: string, sortOrder: "asc" | "desc") => void}
        onSearchChange={handleSearchChange}
        sortBy={sortBy}
        sortOrder={sortOrder}
        search={search}
        rowActions={rowActions}
        addAction={{
          label: "Add Customer",
          onAdd: () => setOpenAdd(true),
        }}
      />
    </div>
  )
}
