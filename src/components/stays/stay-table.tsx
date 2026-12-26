import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import { StatusBadge } from "@components/custom/status-badge";
import { useQuery } from "@components/hooks/use-query";
import type { Stay } from "@types";
import { StaySortBy } from "@types";
import { DollarSign } from "lucide-react";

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
	onCheckout?: (stayId: string) => void;
}

export function StayTable({ initialData, initialTotal, onCheckout }: StayTableProps) {
	const stayQuery = useQuery({
		key: "stay",
		initial: { count: initialTotal, data: initialData },
		load: actions.getStays,
	});

	return (
		<div className="space-y-4">
			<DataTable
				columns={STAY_COLUMNS}
				query={stayQuery}
				rowActions={[
					{
						label: "Checkout",
						icon: DollarSign,
						variant: "default",
						onClick: (row) => onCheckout?.(row.id),
					},
				]}
			/>
		</div>
	);
}
