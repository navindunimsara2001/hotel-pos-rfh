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
import type { PaginationParams } from "@dto/paginated.dto"
import { Category } from "@models/enums"
import { DeleteIcon, Edit3Icon } from "lucide-react"
import { Button } from "@components/ui/button"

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

  const [openAddDish, setOpenAddDish] = React.useState(false)
  const [openAddTour, setOpenAddTour] = React.useState(false)
  const [openAddMassage, setOpenAddMassage] = React.useState(false)
  const [openEdit, setOpenEdit] = React.useState(false)
  const [editingItem, setEditingItem] = React.useState<
    CatalogItemDocument | undefined
  >(undefined)

  // Forces the DataTable to re-run its loader after a mutation.
  const [reloadKey, setReloadKey] = React.useState(0)

  const loader = React.useCallback(
    async (params: PaginationParams): Promise<Paginated<CatalogItemDocument>> => {
      const result = await actions.getCatalogItems(
        params as ListCatalogItemsParams,
      )
      if (result.error) {
        toast({
          title: "Error",
          description: result.error.message,
          type: "error",
        })
        return { data: [], total: 0, page: 1, limit: 10, totalPages: 0 }
      }
      return result.data as Paginated<CatalogItemDocument>
    },
    [toast],
  )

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

    setReloadKey((prev) => prev + 1)
  }

  const handleAddSuccess = () => {
    setReloadKey((prev) => prev + 1)
  }

  const handleEditSuccess = () => {
    setOpenEdit(false)
    setEditingItem(undefined)
    setReloadKey((prev) => prev + 1)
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
      onClick: (row: CatalogItemDocument) =>
        handleDelete(row._id.toString()),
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
        columns={
          CATALOG_ITEM_COLUMNS as unknown as React.ComponentProps<
            typeof DataTable<CatalogItemDocument>
          >["columns"]
        }
        initialData={initialData}
        initialTotal={initialTotal}
        loader={loader}
        reloadKey={reloadKey}
        rowActions={rowActions}
      />
    </div>
  )
}
