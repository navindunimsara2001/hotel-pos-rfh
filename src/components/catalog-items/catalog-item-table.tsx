import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import { StatusBadge } from "@components/custom/status-badge";
import { useMutation, useQuery } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import type { CatalogItem, Dish, Massage, Tour } from "@entities/catalog-item.entity";
import { CatalogItemSortBy, Category } from "@types";
import { DeleteIcon, Edit3Icon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { DishForm } from "./dish-form";
import { MassageForm } from "./massage-form";
import { TourForm } from "./tour-form";

// `category` is the discriminator key and is not declared on the base
// `CatalogItem` type, so rows are read through this narrower type.
type CatalogItemRow = CatalogItem & { category: Category };

const CATALOG_ITEM_COLUMNS = [
	{
		key: CatalogItemSortBy.CODE,
		header: "Code",
		sortable: true,
		cell: (row: CatalogItem) => row.code,
	},
	{
		key: CatalogItemSortBy.NAME,
		header: "Name",
		sortable: true,
		cell: (row: CatalogItem) => row.name,
	},
	{
		key: CatalogItemSortBy.CATEGORY,
		header: "Category",
		sortable: true,
		cell: (row: CatalogItem) => <StatusBadge value={(row as CatalogItemRow).category} />,
	},
	{
		key: CatalogItemSortBy.PRICE,
		header: "Price",
		sortable: true,
		cell: (row: CatalogItem) => `LKR ${Number(row.price).toFixed(2)}`,
	},
	{
		key: CatalogItemSortBy.ACTIVE,
		header: "Status",
		sortable: true,
		cell: (row: CatalogItem) => <StatusBadge value={row.active ? "Active" : "Inactive"} />,
	},
	{
		key: CatalogItemSortBy.CREATED_AT,
		header: "Created",
		sortable: true,
		cell: (row: CatalogItem) => new Date(row.createdAt).toLocaleDateString(),
	},
];

interface CatalogItemTableProps {
	initialData: CatalogItem[];
	initialTotal: number;
}

export function CatalogItemTable({ initialData, initialTotal }: CatalogItemTableProps) {
	const [openAddDish, setOpenAddDish] = React.useState(false);
	const [openAddTour, setOpenAddTour] = React.useState(false);
	const [openAddMassage, setOpenAddMassage] = React.useState(false);
	const [openEdit, setOpenEdit] = React.useState(false);
	const [editingItem, setEditingItem] = React.useState<CatalogItem | undefined>(undefined);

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
			onClick: (row: CatalogItem) => {
				setEditingItem(row);
				setOpenEdit(true);
			},
		},
		{
			label: "Delete",
			icon: DeleteIcon,
			variant: "destructive" as const,
			onClick: (row: CatalogItem) => handleDelete(row.id),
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
						<DishForm open={openEdit} onClose={onClose} item={editingItem as Dish} />
					)}
					{(editingItem as CatalogItemRow).category === Category.TOUR && (
						<TourForm open={openEdit} onClose={onClose} item={editingItem as Tour} />
					)}
					{(editingItem as CatalogItemRow).category === Category.MASSAGE && (
						<MassageForm open={openEdit} onClose={onClose} item={editingItem as Massage} />
					)}
				</>
			)}

			<DataTable columns={CATALOG_ITEM_COLUMNS} query={catalogItemQuery} rowActions={rowActions} />
		</div>
	);
}
