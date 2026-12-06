import * as React from "react"
import { actions } from "astro:actions"
import { useToast } from "@components/hooks/use-toast"
import { DataTable } from "@components/data-table"
import { DishForm } from "./dish-form"
import { TourForm } from "./tour-form"
import { MassageForm } from "./massage-form"
import type {
  CatalogItemDocument,
  DishDocument,
  MassageDocument,
  TourDocument,
} from "@models/catalog_item.model"
import type { Paginated, ListCatalogItemsParams } from "@actions/catalog-items"
import { Category } from "@models/enums"
import { DeleteIcon, Edit3Icon } from "lucide-react"
import { Button } from "@components/ui/button"

type SortBy =
  | "code"
  | "name"
  | "category"
  | "price"
  | "active"
  | "createdAt"
  | "updatedAt"

// `category` is the Mongoose discriminator key and is not declared on the base
// `CatalogItemDocument` type, so rows are read through this narrower type.
type CatalogItemRow = CatalogItemDocument & { category: Category }

const CATALOG_ITEM_COLUMNS = [
  {
    key: "code" as const,
    header: "Code",
    sortable: true,
    cell: (row: CatalogItemDocument) => row.code,
  },
  {
    key: "name" as const,
    header: "Name",
    sortable: true,
    cell: (row: CatalogItemDocument) => row.name,
  },
  {
    key: "category" as const,
    header: "Category",
    sortable: true,
    cell: (row: CatalogItemDocument) => (row as CatalogItemRow).category,
  },
  {
    key: "price" as const,
    header: "Price",
    sortable: true,
    cell: (row: CatalogItemDocument) => `LKR ${Number(row.price ?? 0).toFixed(2)}`,
  },
  {
    key: "active" as const,
    header: "Active",
    sortable: true,
    cell: (row: CatalogItemDocument) => (row.active ? "Yes" : "No"),
  },
  {
    key: "createdAt" as const,
    header: "Created",
    sortable: true,
    cell: (row: CatalogItemDocument) =>
      new Date(row.createdAt).toLocaleDateString(),
  },
]

interface CatalogItemTableProps {
  initialData: CatalogItemDocument[]
  initialTotal: number
}

export function CatalogItemTable({
  initialData,
  initialTotal,
}: CatalogItemTableProps) {
  const { toast } = useToast()

  const [data, setData] = React.useState<CatalogItemDocument[]>(initialData)
  const [totalCount, setTotalCount] = React.useState(initialTotal)
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(10)
  const [sortBy, setSortBy] = React.useState<SortBy>("code")
  const [sortOrder, setSortOrder] = React.useState<"asc" | "desc">("asc")
  const [search, setSearch] = React.useState("")

  const [openAddDish, setOpenAddDish] = React.useState(false)
  const [openAddTour, setOpenAddTour] = React.useState(false)
  const [openAddMassage, setOpenAddMassage] = React.useState(false)
  const [openEdit, setOpenEdit] = React.useState(false)
  const [editingItem, setEditingItem] = React.useState<
    CatalogItemDocument | undefined
  >(undefined)

  const fetchCatalogItems = React.useCallback(
    async (params: ListCatalogItemsParams) => {
      const result = await actions.getCatalogItems(params)
      if (result.error) {
        toast({
          title: "Error",
          description: result.error.message,
          type: "error",
        })
        return
      }
      const paginated = result.data as Paginated<CatalogItemDocument>
      setData(paginated.data)
      setTotalCount(paginated.total)
    },
    [toast],
  )

  React.useEffect(() => {
    fetchCatalogItems({ page, limit: pageSize, search, sortBy, sortOrder })
  }, [fetchCatalogItems, page, pageSize, sortBy, sortOrder, search])

  const handleSearchChange = (value: string) => {
    setPage(1)
    setSearch(value)
  }

  const handleDelete = async (id: string) => {
    if (
      !window.confirm("Are you sure you want to delete this catalog item?")
    ) {
      return
    }

    const result = await actions.deleteCatalogItem({ id })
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
      description: "Catalog item deleted successfully",
      type: "success",
    })

    fetchCatalogItems({ page, limit: pageSize, search, sortBy, sortOrder })
  }

  const handleAddSuccess = () => {
    fetchCatalogItems({ page, limit: pageSize, search, sortBy, sortOrder })
  }

  const handleEditSuccess = () => {
    setOpenEdit(false)
    setEditingItem(undefined)
    fetchCatalogItems({ page, limit: pageSize, search, sortBy, sortOrder })
  }

  const rowActions = [
    {
      label: "Edit",
      icon: <Edit3Icon />,
      variant: "outline" as const,
      onClick: (row: CatalogItemDocument) => {
        setEditingItem(row)
        setOpenEdit(true)
      },
    },
    {
      label: "Delete",
      icon: <DeleteIcon />,
      variant: "destructive" as const,
      onClick: (row: CatalogItemDocument) => handleDelete(row._id.toString()),
    },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setOpenAddDish(true)}>Add Dish</Button>
        <Button onClick={() => setOpenAddTour(true)}>Add Tour</Button>
        <Button onClick={() => setOpenAddMassage(true)}>Add Massage</Button>
      </div>

      <DishForm
        open={openAddDish}
        onClose={() => setOpenAddDish(false)}
        onSuccess={handleAddSuccess}
      />
      <TourForm
        open={openAddTour}
        onClose={() => setOpenAddTour(false)}
        onSuccess={handleAddSuccess}
      />
      <MassageForm
        open={openAddMassage}
        onClose={() => setOpenAddMassage(false)}
        onSuccess={handleAddSuccess}
      />

      {editingItem && (
        <>
          {(editingItem as CatalogItemRow).category === Category.DINING && (
            <DishForm
              open={openEdit}
              onClose={() => setOpenEdit(false)}
              onSuccess={handleEditSuccess}
              item={editingItem as DishDocument}
            />
          )}
          {(editingItem as CatalogItemRow).category === Category.TOUR && (
            <TourForm
              open={openEdit}
              onClose={() => setOpenEdit(false)}
              onSuccess={handleEditSuccess}
              item={editingItem as TourDocument}
            />
          )}
          {(editingItem as CatalogItemRow).category === Category.MASSAGE && (
            <MassageForm
              open={openEdit}
              onClose={() => setOpenEdit(false)}
              onSuccess={handleEditSuccess}
              item={editingItem as MassageDocument}
            />
          )}
        </>
      )}

      <DataTable
        data={data}
        columns={
          CATALOG_ITEM_COLUMNS as unknown as React.ComponentProps<
            typeof DataTable<CatalogItemDocument>
          >["columns"]
        }
        totalCount={totalCount}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        onSortChange={
          ((newSortBy: string, newSortOrder: "asc" | "desc") => {
            setSortBy(newSortBy as SortBy)
            setSortOrder(newSortOrder)
            setPage(1)
          }) as (sortBy: string, sortOrder: "asc" | "desc") => void
        }
        onSearchChange={handleSearchChange}
        sortBy={sortBy}
        sortOrder={sortOrder}
        search={search}
        rowActions={rowActions}
      />
    </div>
  )
}
