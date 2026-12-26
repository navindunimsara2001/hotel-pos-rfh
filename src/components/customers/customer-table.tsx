import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import { StatusBadge } from "@components/custom/status-badge";
import { useMutation, useQuery } from "@components/hooks/use-query";
import type { Customer } from "@types";
import { CustomerSortBy } from "@types";
import { DeleteIcon, Edit3Icon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { CustomerForm } from "./customer-form";

const CUSTOMER_COLUMNS = [
	{
		key: CustomerSortBy.FULL_NAME,
		header: "Full Name",
		sortable: true,
		cell: (row: Customer) => row.fullName,
	},
	{
		key: CustomerSortBy.PHONE,
		header: "Phone",
		sortable: true,
		cell: (row: Customer) => row.phone,
	},
	{
		key: CustomerSortBy.EMAIL,
		header: "Email",
		sortable: true,
		cell: (row: Customer) => row.email,
	},
	{
		key: CustomerSortBy.CUSTOMER_TYPE,
		header: "Type",
		sortable: true,
		cell: (row: Customer) => <StatusBadge value={row.customerType} />,
	},
	{
		key: CustomerSortBy.CREATED_AT,
		header: "Created",
		sortable: true,
		cell: (row: Customer) => new Date(row.createdAt).toLocaleDateString(),
	},
];

interface CustomerTableProps {
	initialData: Customer[];
	initialTotal: number;
}

export function CustomerTable({ initialData, initialTotal }: CustomerTableProps) {
	const [openDialog, setOpenDialog] = React.useState(false);
	const [editingCustomer, setEditingCustomer] = React.useState<Customer | undefined>(undefined);

	const customerQuery = useQuery({
		key: "customer",
		initial: { count: initialTotal, data: initialData },
		load: actions.getCustomers,
	});

	const deleteCustomer = useMutation({
		key: "customer",
		mutate: actions.deleteCustomer,
		onSuccess: () => {
			toast.success("Customer deleted successfully");
		},
	});

	const handleDelete = async (id: string) => {
		if (!window.confirm("Are you sure you want to delete this customer?")) return;
		await deleteCustomer({ id: id });
	};

	const rowActions = [
		{
			label: "Edit",
			icon: Edit3Icon,
			variant: "outline" as const,
			onClick: (row: Customer) => {
				setEditingCustomer(row);
				setOpenDialog(true);
			},
		},
		{
			label: "Delete",
			icon: DeleteIcon,
			variant: "destructive" as const,
			onClick: (row: Customer) => handleDelete(row.id),
		},
	];

	return (
		<div className="space-y-4">
			<CustomerForm open={openDialog} onClose={() => setOpenDialog(false)} customer={editingCustomer} />

			<DataTable
				columns={CUSTOMER_COLUMNS}
				query={customerQuery}
				rowActions={rowActions}
				addAction={{
					label: "Add Customer",
					onAdd: () => {
						setEditingCustomer(undefined);
						setOpenDialog(true);
					},
				}}
			/>
		</div>
	);
}
