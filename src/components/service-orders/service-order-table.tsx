import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import { useMutation, useQuery } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import type { ServiceOrderDocument } from "@types";
import { OrderStatus, ServiceOrderSortBy } from "@types";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { ServiceOrderFormDialog } from "./service-order-form-dialog";

const STATUS_VARIANTS: Record<string, string> = {
	[OrderStatus.PENDING]: "border-input/20 bg-input/10 text-muted-foreground",
	[OrderStatus.CONFIRMED]: "border-primary/20 bg-primary/10 text-primary-foreground",
	[OrderStatus.IN_PROGRESS]: "border-accent/20 bg-accent/10 text-accent-foreground",
	[OrderStatus.COMPLETED]: "border-secondary/20 bg-secondary/10 text-secondary-foreground",
	[OrderStatus.CANCELLED]: "border-destructive/20 bg-destructive/10 text-destructive",
};

const SERVICE_ORDER_COLUMNS = [
	{
		key: ServiceOrderSortBy.ORDER_NO,
		header: "Order No.",
		sortable: true,
		cell: (row: ServiceOrderDocument) => row.orderNo,
	},
	{
		key: ServiceOrderSortBy.CATEGORY,
		header: "Category",
		sortable: true,
		cell: (row: ServiceOrderDocument) => <span className="text-xs capitalize">{row.category}</span>,
	},
	{
		key: "customerName",
		header: "Customer",
		sortable: true,
		cell: (row: ServiceOrderDocument) => row.customerId?.toString() || "-",
	},
	{
		key: ServiceOrderSortBy.BILLING_MODE,
		header: "Billing",
		sortable: true,
		cell: (row: ServiceOrderDocument) => <span className="text-xs capitalize">{row.billingMode}</span>,
	},
	{
		key: ServiceOrderSortBy.STATUS,
		header: "Status",
		sortable: true,
		cell: (row: ServiceOrderDocument) => {
			const variant = STATUS_VARIANTS[row.status] || STATUS_VARIANTS[OrderStatus.PENDING];
			return (
				<span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${variant}`}>
					{row.status}
				</span>
			);
		},
	},
	{
		key: "total",
		header: "Total",
		sortable: true,
		cell: (row: ServiceOrderDocument) => {
			const total = (row as { total?: number }).total ?? 0;
			return total.toFixed(2);
		},
	},
];

interface ServiceOrderTableProps {
	initialData: ServiceOrderDocument[];
	initialTotal: number;
}

export function ServiceOrderTable({ initialData, initialTotal }: ServiceOrderTableProps) {
	const [dialogOpen, setDialogOpen] = React.useState(false);
	const serviceOrderQuery = useQuery({
		key: "service-order",
		initial: { count: initialTotal, data: initialData },
		load: actions.getServiceOrders,
	});

	const completeServiceOrder = useMutation({
		key: "service-order",
		mutate: actions.completeServiceOrder,
		onSuccess: () => toast.success("Order completed"),
	});

	const deleteServiceOrder = useMutation({
		key: "service-order",
		mutate: actions.deleteServiceOrder,
		onSuccess: () => toast.success("Order deleted"),
	});

	const handleComplete = async (orderId: string) => {
		await completeServiceOrder({ id: orderId });
	};

	const handleDelete = async (orderId: string) => {
		if (!window.confirm("Delete this order?")) return;
		await deleteServiceOrder({ id: orderId });
	};

	const rowActions = [
		{
			label: "Complete",
			icon: CheckCircle2,
			variant: "default" as const,
			onClick: (row: ServiceOrderDocument) => {
				if (row.status === OrderStatus.COMPLETED) return;
				handleComplete(row._id.toString());
			},
		},
		{
			label: "Delete",
			icon: Trash2,
			variant: "destructive" as const,
			onClick: (row: ServiceOrderDocument) => {
				if (row.billId) {
					toast.error("Cannot delete a billed order");
					return;
				}
				handleDelete(row._id.toString());
			},
		},
	];

	return (
		<div className="space-y-4">
			<div className="mb-6 flex items-center gap-2">
				<Button onClick={() => setDialogOpen(true)}>
					<Plus className="mr-2 h-4 w-4" />
					New Service Order
				</Button>
			</div>
			<ServiceOrderFormDialog
				open={dialogOpen}
				onOpenChange={setDialogOpen}
			/>
			<DataTable columns={SERVICE_ORDER_COLUMNS} query={serviceOrderQuery} rowActions={rowActions} />
		</div>
	);
}
