"use client";

import { Button } from "@components/ui/button";
import { Printer } from "lucide-react";
import * as React from "react";

interface BillPrintButtonProps {
	billId: string;
	label?: string;
	className?: string;
}

export function BillPrintButton({ billId, label = "Print Bill", className }: BillPrintButtonProps) {
	const [printing, setPrinting] = React.useState(false);

	const handlePrint = () => {
		setPrinting(true);
		const iframe = document.createElement("iframe");
		iframe.style.position = "absolute";
		iframe.style.width = "0";
		iframe.style.height = "0";
		iframe.style.border = "0";
		iframe.style.opacity = "0";
		iframe.src = `/bill/${billId}`;

		iframe.onload = () => {
			try {
				iframe.contentWindow?.focus();
				iframe.contentWindow?.print();
			} catch (err) {
				console.error("Print failed:", err);
			} finally {
				setPrinting(false);
				// Remove the iframe after printing
				setTimeout(() => {
					if (iframe.parentNode) {
						iframe.parentNode.removeChild(iframe);
					}
				}, 500);
			}
		};

		document.body.appendChild(iframe);
	};

	return (
		<Button type="button" onClick={handlePrint} disabled={printing} className={className} size="sm">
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
