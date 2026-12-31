"use client";

import * as React from "react";

export function usePrintBill() {
	const [printing, setPrinting] = React.useState(false);

	const printBill = (billId: string) => {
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
				setTimeout(() => {
					if (iframe.parentNode) {
						iframe.parentNode.removeChild(iframe);
					}
				}, 500);
			}
		};

		document.body.appendChild(iframe);
	};

	return { printBill, printing };
}
