import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import { StatusBadge } from "@components/custom/status-badge";
import { useMutation, useQuery } from "@components/hooks/use-query";
import type { Staff } from "@types";
import { StaffSortBy } from "@types";
import { DeleteIcon, Edit3Icon } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { StaffForm } from "./staff-form";

const STAFF_COLUMNS = [
	{
		key: StaffSortBy.FULL_NAME,
		header: "Full Name",
		sortable: true,
		cell: (row: Staff) => row.fullName,
	},
	{
		key: StaffSortBy.EMAIL,
		header: "Email",
		sortable: true,
		cell: (row: Staff) => row.email,
	},
	{
		key: StaffSortBy.PHONE,
		header: "Phone",
		sortable: true,
		cell: (row: Staff) => row.phone,
	},
	{
		key: StaffSortBy.ROLE,
		header: "Role",
		sortable: true,
		cell: (row: Staff) => <StatusBadge value={row.role} />,
	},
	{
		key: StaffSortBy.ACTIVE,
		header: "Status",
		sortable: true,
		cell: (row: Staff) => <StatusBadge value={row.active ? "Active" : "Inactive"} />,
	},
	{
		key: StaffSortBy.CREATED_AT,
		header: "Created",
		sortable: true,
		cell: (row: Staff) => new Date(row.createdAt).toLocaleDateString(),
	},
];

interface StaffTableProps {
	initialData: Staff[];
	initialTotal: number;
}

export function StaffTable({ initialData, initialTotal }: StaffTableProps) {
	const [openDialog, setOpenDialog] = React.useState(false);
	const [editingStaff, setEditingStaff] = React.useState<Staff | undefined>(undefined);

	const staffQuery = useQuery({
		key: "staff",
		initial: { count: initialTotal, data: initialData },
		load: actions.getStaff,
	});

	const deleteStaff = useMutation({
		key: "staff",
		mutate: actions.deleteStaff,
		onSuccess: () => {
			toast.success("Staff member deleted successfully");
		},
	});

	const handleDelete = async (id: string) => {
		if (!window.confirm("Are you sure you want to delete this staff member?")) return;
		await deleteStaff({ id: id });
	};

	const rowActions = [
		{
			label: "Edit",
			icon: Edit3Icon,
			variant: "outline" as const,
			onClick: (row: Staff) => {
				setEditingStaff(row);
				setOpenDialog(true);
			},
		},
		{
			label: "Delete",
			icon: DeleteIcon,
			variant: "destructive" as const,
			onClick: (row: Staff) => handleDelete(row.id),
		},
	];

	return (
		<div className="space-y-4">
			<StaffForm open={openDialog} onClose={() => setOpenDialog(false)} staff={editingStaff} />

			<DataTable
				columns={STAFF_COLUMNS}
				query={staffQuery}
				rowActions={rowActions}
				addAction={{
					label: "Add Staff",
					onAdd: () => {
						setEditingStaff(undefined);
						setOpenDialog(true);
					},
				}}
			/>
		</div>
	);
}
