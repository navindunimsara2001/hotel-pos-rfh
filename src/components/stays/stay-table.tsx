import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import { StatusBadge } from "@components/custom/status-badge";
import { useQuery } from "@components/hooks/use-query";
import { StayEditDialog } from "@components/stays/stay-edit-dialog";
import { StayLedgerDialog } from "@components/stays/stay-ledger-dialog";
import type { Stay } from "@types";
import { StaySortBy, StayStatus } from "@types";
import { Pencil, ReceiptText } from "lucide-react";
import * as React from "react";

const STAY_COLUMNS = [
	{
		key: "guestName",
		header: "Guest",
		sortable: true,
		cell: (row: Stay) => row.guestName,
	},
	{
		key: StaySortBy.ROOM_NUMBER,
		header: "Room",
		sortable: true,
		cell: (row: Stay) => row.roomNumber,
	},
	{
		key: "status",
		header: "Status",
		sortable: true,
		cell: (row: Stay) => <StatusBadge value={row.status} />,
	},
	{
		key: StaySortBy.CHECK_IN_AT,
		header: "Check In",
		sortable: true,
		cell: (row: Stay) => new Date(row.checkInAt).toLocaleString(),
	},
	{
		key: "expectedCheckOutDate",
		header: "Expected Check Out",
		sortable: true,
		cell: (row: Stay) => (row.expectedCheckOutDate ? new Date(row.expectedCheckOutDate).toLocaleDateString() : "-"),
	},
	{
		key: StaySortBy.ROOM_CHARGE_TOTAL,
		header: "Room Charge",
		sortable: true,
		cell: (row: Stay) => row.roomChargeTotal.toFixed(2),
	},
];

interface StayTableProps {
	initialData: Stay[];
	initialTotal: number;
}

export function StayTable({ initialData, initialTotal }: StayTableProps) {
	const [editingStay, setEditingStay] = React.useState<Stay | null>(null);
	const [ledgerStay, setLedgerStay] = React.useState<Stay | null>(null);
	const stayQuery = useQuery({
		key: "stay",
		initial: { count: initialTotal, data: initialData },
		load: actions.getStays,
	});

	const rowActions = [
		{
			label: "View Bill",
			icon: ReceiptText,
			variant: "outline" as const,
			onClick: (row: Stay) => setLedgerStay(row),
		},
		{
			label: "Edit Guest",
			icon: Pencil,
			variant: "outline" as const,
			hidden: (row: Stay) => row.status !== StayStatus.CHECKED_IN,
			onClick: (row: Stay) => setEditingStay(row),
		},
	];

	return (
		<div className="space-y-4">
			<StayEditDialog stay={editingStay} onClose={() => setEditingStay(null)} />
			<StayLedgerDialog stay={ledgerStay} onClose={() => setLedgerStay(null)} />
			<DataTable columns={STAY_COLUMNS} query={stayQuery} rowActions={rowActions} />
		</div>
	);
}
