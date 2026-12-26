import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import { StatusBadge } from "@components/custom/status-badge";
import { useMutation, useQuery } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import type { ServiceOrder } from "@types";
import { OrderStatus, ServiceOrderSortBy } from "@types";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { ServiceOrderFormDialog } from "./service-order-form-dialog";

const SERVICE_ORDER_COLUMNS = [
	{
		key: ServiceOrderSortBy.ORDER_NO,
		header: "Order No.",
		sortable: true,
		cell: (row: ServiceOrder) => row.orderNo,
	},
	{
		key: ServiceOrderSortBy.CATEGORY,
		header: "Category",
		sortable: true,
		cell: (row: ServiceOrder) => <span className="text-sm capitalize">{row.category}</span>,
	},
	{
		key: "customerName",
		header: "Customer",
		sortable: true,
		cell: (row: ServiceOrder) => row.customerId?.toString() || "-",
	},
	{
		key: ServiceOrderSortBy.BILLING_MODE,
		header: "Billing",
		sortable: true,
		cell: (row: ServiceOrder) => <span className="text-sm capitalize">{row.billingMode}</span>,
	},
	{
		key: ServiceOrderSortBy.STATUS,
		header: "Status",
		sortable: true,
		cell: (row: ServiceOrder) => <StatusBadge value={row.status} />,
	},
	{
		key: "total",
		header: "Total",
		sortable: true,
		cell: (row: ServiceOrder) => {
			const total = (row as { total?: number }).total ?? 0;
			return total.toFixed(2);
		},
	},
];

interface ServiceOrderTableProps {
	initialData: ServiceOrder[];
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
		mutate: actions.createServiceBill,
		onSuccess: () => toast.success("Order completed"),
	});

	const deleteServiceOrder = useMutation({
		key: "service-order",
		mutate: actions.cancelServiceOrder,
		onSuccess: () => toast.success("Order canceled"),
	});

	const handleComplete = async (orderId: string) => {
		await completeServiceOrder({ orderId });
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
			onClick: (row: ServiceOrder) => {
				if (row.status === OrderStatus.COMPLETED) return;
				handleComplete(row.id);
			},
		},
		{
			label: "Delete",
			icon: Trash2,
			variant: "destructive" as const,
			onClick: (row: ServiceOrder) => {
				if (row.billId) {
					toast.error("Cannot delete a billed order");
					return;
				}
				handleDelete(row.id);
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
			<ServiceOrderFormDialog open={dialogOpen} onOpenChange={setDialogOpen} />
			<DataTable columns={SERVICE_ORDER_COLUMNS} query={serviceOrderQuery} rowActions={rowActions} />
		</div>
	);
}
