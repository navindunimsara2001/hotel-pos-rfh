"use client";

import { Button } from "@components/ui/button";
import { usePrintBill } from "@hooks/use-print-bill";
import { Printer } from "lucide-react";

interface BillPrintButtonProps {
	billId: string;
	label?: string;
	className?: string;
}

export function BillPrintButton({ billId, label = "Print Bill", className }: BillPrintButtonProps) {
	const { printBill, printing } = usePrintBill();

	return (
		<Button type="button" onClick={() => printBill(billId)} disabled={printing} className={className} size="sm">
			{printing ? (
				<>
					<Printer className="mr-2 h-4 w-4 animate-spin" />
					Printing...
				</>
			) : (
				<>
					<Printer className="mr-2 h-4 w-4" />
					{label}
				</>
			)}
		</Button>
	);
}
