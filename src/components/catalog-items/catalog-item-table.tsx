import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import { useMutation, useQuery } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import type { CatalogItemDocument, DishDocument, MassageDocument, TourDocument } from "@types";
import { CatalogItemSortBy, Category } from "@types";
import { DeleteIcon, Edit3Icon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { DishForm } from "./dish-form";
import { MassageForm } from "./massage-form";
import { TourForm } from "./tour-form";

// `category` is the Mongoose discriminator key and is not declared on the base
// `CatalogItemDocument` type, so rows are read through this narrower type.
type CatalogItemRow = CatalogItemDocument & { category: Category };

const CATALOG_ITEM_COLUMNS = [
	{
		key: CatalogItemSortBy.CODE,
		header: "Code",
		sortable: true,
		cell: (row: CatalogItemDocument) => row.code,
	},
	{
		key: CatalogItemSortBy.NAME,
		header: "Name",
		sortable: true,
		cell: (row: CatalogItemDocument) => row.name,
	},
	{
		key: CatalogItemSortBy.CATEGORY,
		header: "Category",
		sortable: true,
		cell: (row: CatalogItemDocument) => (row as CatalogItemRow).category,
	},
	{
		key: CatalogItemSortBy.PRICE,
		header: "Price",
		sortable: true,
		cell: (row: CatalogItemDocument) => `LKR ${Number(row.price ?? 0).toFixed(2)}`,
	},
	{
		key: CatalogItemSortBy.ACTIVE,
		header: "Active",
		sortable: true,
		cell: (row: CatalogItemDocument) => (row.active ? "Yes" : "No"),
	},
	{
		key: CatalogItemSortBy.CREATED_AT,
		header: "Created",
		sortable: true,
		cell: (row: CatalogItemDocument) => new Date(row.createdAt).toLocaleDateString(),
	},
];

interface CatalogItemTableProps {
	initialData: CatalogItemDocument[];
	initialTotal: number;
}

export function CatalogItemTable({ initialData, initialTotal }: CatalogItemTableProps) {
	const [openAddDish, setOpenAddDish] = React.useState(false);
	const [openAddTour, setOpenAddTour] = React.useState(false);
	const [openAddMassage, setOpenAddMassage] = React.useState(false);
	const [openEdit, setOpenEdit] = React.useState(false);
	const [editingItem, setEditingItem] = React.useState<CatalogItemDocument | undefined>(undefined);

	const catalogItemQuery = useQuery({
		key: "catalog-item",
		initial: { count: initialTotal, data: initialData },
		load: actions.getCatalogItems,
	});

	const deleteCatalogItem = useMutation({
		key: "catalog-item",
		mutate: actions.deleteCatalogItem,
		onSuccess: () => toast.success("Catalog item deleted successfully"),
	});

	const handleDelete = async (id: string) => {
		if (!window.confirm("Are you sure you want to delete this catalog item?")) {
			return;
		}

		await deleteCatalogItem({ id });
	};

	const onClose = () => {
		setOpenEdit(false);
		setOpenAddDish(false);
		setOpenAddMassage(false);
		setOpenAddTour(false);
		setEditingItem(undefined);
	};

	const rowActions = [
		{
			label: "Edit",
			icon: Edit3Icon,
			variant: "outline" as const,
			onClick: (row: CatalogItemDocument) => {
				setEditingItem(row);
				setOpenEdit(true);
			},
		},
		{
			label: "Delete",
			icon: DeleteIcon,
			variant: "destructive" as const,
			onClick: (row: CatalogItemDocument) => handleDelete(row._id.toString()),
		},
	];

	return (
		<div className="space-y-4">
			<div className="flex flex-wrap gap-2">
				<Button onClick={() => setOpenAddDish(true)}>Add Dish</Button>
				<Button onClick={() => setOpenAddTour(true)}>Add Tour</Button>
				<Button onClick={() => setOpenAddMassage(true)}>Add Massage</Button>
			</div>

			<DishForm open={openAddDish} onClose={onClose} />
			<TourForm open={openAddTour} onClose={onClose} />
			<MassageForm open={openAddMassage} onClose={onClose} />

			{editingItem && (
				<>
					{(editingItem as CatalogItemRow).category === Category.DINING && (
						<DishForm open={openEdit} onClose={onClose} item={editingItem as DishDocument} />
					)}
					{(editingItem as CatalogItemRow).category === Category.TOUR && (
						<TourForm open={openEdit} onClose={onClose} item={editingItem as TourDocument} />
					)}
					{(editingItem as CatalogItemRow).category === Category.MASSAGE && (
						<MassageForm open={openEdit} onClose={onClose} item={editingItem as MassageDocument} />
					)}
				</>
			)}

			<DataTable columns={CATALOG_ITEM_COLUMNS} query={catalogItemQuery} rowActions={rowActions} />
		</div>
	);
}
