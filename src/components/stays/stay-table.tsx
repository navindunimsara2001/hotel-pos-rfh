import { actions } from "astro:actions";
import { DataTable } from "@components/custom/data-table";
import type { ListStaysParams } from "@dto/stay.dto";
import type { StayDocument } from "@types";
import { StaySortBy, StayStatus } from "@types";
import { DollarSign } from "lucide-react";

const STAY_COLUMNS = [
	{
		key: "guestName",
		header: "Guest",
		sortable: true,
		cell: (row: StayDocument) => row.guestName,
	},
	{
		key: StaySortBy.ROOM_NUMBER,
		header: "Room",
		sortable: true,
		cell: (row: StayDocument) => row.roomNumber,
	},
	{
		key: "status",
		header: "Status",
		sortable: true,
		cell: (row: StayDocument) => {
			const variant =
				row.status === StayStatus.CHECKED_IN
					? "border-accent/20 bg-accent/10 text-accent-foreground"
					: row.status === StayStatus.CHECKED_OUT
						? "border-secondary/20 bg-secondary/10 text-secondary-foreground"
						: "border-destructive/20 bg-destructive/10 text-destructive";
			return (
				<span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${variant}`}>
					{row.status}
				</span>
			);
		},
	},
	{
		key: StaySortBy.CHECK_IN_AT,
		header: "Check In",
		sortable: true,
		cell: (row: StayDocument) => new Date(row.checkInAt).toLocaleString(),
	},
	{
		key: "expectedCheckOutDate",
		header: "Expected Check Out",
		sortable: true,
		cell: (row: StayDocument) =>
			row.expectedCheckOutDate ? new Date(row.expectedCheckOutDate).toLocaleDateString() : "-",
	},
	{
		key: StaySortBy.ROOM_CHARGE_TOTAL,
		header: "Room Charge",
		sortable: true,
		cell: (row: StayDocument) => row.roomChargeTotal.toFixed(2),
	},
];

interface StayTableProps {
	initialData: StayDocument[];
	initialTotal: number;
	onCheckout?: (stayId: string) => void;
	reloadKey?: number;
}

export function StayTable({ initialData, initialTotal, onCheckout, reloadKey = 0 }: StayTableProps) {
	return (
		<div className="space-y-4">
			<DataTable
				columns={STAY_COLUMNS}
				initialData={initialData}
				initialTotal={initialTotal}
				loader={(v: ListStaysParams) => actions.getStays(v)}
				reloadKey={reloadKey}
				rowActions={[
					{
						label: "Checkout",
						icon: DollarSign,
						variant: "default",
						onClick: (row) => onCheckout?.(row._id.toString()),
					},
				]}
			/>
		</div>
	);
}
