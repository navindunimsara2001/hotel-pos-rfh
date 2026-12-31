"use client";

import type { CartPrice } from "@hooks/use-cart";
import { formatMoney } from "@utils/client";

interface OrderTotalsProps {
	cart: CartPrice;
}

export function OrderTotals({ cart }: OrderTotalsProps) {
	return (
		<div className="space-y-1 border-t pt-3">
			<div className="flex justify-between text-sm">
				<span>Subtotal</span>
				<span>{formatMoney(cart.subtotal)}</span>
			</div>
			{cart.serviceCharge > 0 && (
				<div className="flex justify-between text-sm">
					<span>Service Charge ({cart.serviceChargePercent}%)</span>
					<span>{formatMoney(cart.serviceCharge)}</span>
				</div>
			)}
			{cart.taxAmount > 0 && (
				<div className="flex justify-between text-sm">
					<span>Tax ({cart.taxPercent}%)</span>
					<span>{formatMoney(cart.taxAmount)}</span>
				</div>
			)}
			<div className="flex justify-between text-sm font-medium">
				<span>Total</span>
				<span>{formatMoney(cart.grandTotal)}</span>
			</div>
		</div>
	);
}
