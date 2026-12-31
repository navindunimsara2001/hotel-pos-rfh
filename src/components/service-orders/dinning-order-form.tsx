"use client";

import { actions } from "astro:actions";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@components/ui/card";
import type { BillMode } from "@dto/service-order.dto";
import { useCart } from "@hooks/use-cart";
import { type CatalogItem, Category } from "@types";
import { User } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { BillPrintButton } from "../ui/bill-print-button";
import { BillModeSelect } from "./pos/bill-mode-select";
import CartList from "./pos/cart-list";
import { OrderTotals } from "./pos/order-totals";
import SearchPanel from "./pos/search-panel";

interface PosOrderFormProps {
	settings: { serviceChargePercentage: number; taxPercentage: number };
}

export function PosOrderForm({ settings }: PosOrderFormProps) {
	const [billMode, setBillMode] = React.useState<BillMode | null>(null);
	const [billId, setBillId] = React.useState<string | null>(null);
	const [submitting, setSubmitting] = React.useState(false);

	const cart = useCart(settings);

	const handleSubmit = async () => {
		if (cart.items.length === 0) {
			toast.error("Add at least one item to the order");
			return;
		}

		if (!billMode) {
			toast.error("Please complete the billing and customer selection.");
			return;
		}

		setSubmitting(true);
		try {
			const orderResult = await actions.createServiceOrder({
				category: Category.DINING,
				billMode: billMode,
				items: cart.items.map((item) => ({
					itemId: item.itemId,
					quantity: item.quantity,
					discountType: item.discountType,
					discountValue: item.discountValue,
					notes: item.notes,
				})),
			});

			if (orderResult.error) {
				toast.error(orderResult.error.message ?? "Failed to create order");
				return;
			}

			const order = orderResult.data as { id: string };
			toast.success("Order created");

			// Generate a service bill for PAY_NOW orders so they can be printed.
			if (billMode?.type === "walk_in" || billMode?.type === "customer_buy") {
				const billResult = await actions.createServiceBill({ orderId: order.id });
				if (billResult.error) {
					toast.error(billResult.error.message ?? "Failed to generate bill");
				} else {
					const bill = billResult.data as { id: string };
					setBillId(bill.id);
					toast.success("Bill generated");
				}
			}

			cart.clear();
			setBillMode(null);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Failed to create order");
		} finally {
			setSubmitting(false);
		}
	};

	const handleAddToCart = (item: CatalogItem) => {
		if (billId) {
			setBillId(null);
		}
		cart.addToCart(item);
	};

	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
			{/* Left: Catalog */}
			<SearchPanel
				category={Category.DINING}
				addToCart={handleAddToCart}
				cart={cart.items}
				clearCart={cart.clear}
				showCode
			/>

			{/* Right: Order */}
			<div className="relative space-y-4 lg:col-span-4">
				<Card className="sticky top-0">
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<User className="h-5 w-5" />
							Order
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<BillModeSelect value={billMode} onChange={setBillMode} />
						<CartList cart={cart} />
						<OrderTotals cart={cart.price} />

						<Button
							type="button"
							variant="orange"
							onClick={handleSubmit}
							disabled={submitting || cart.items.length === 0 || !billMode}
							className="w-full"
						>
							{submitting ? "Processing..." : billMode?.type === "room_charge" ? "Charge to Room" : "Create Order"}
						</Button>

						{billId && (
							<div className="mt-4">
								<BillPrintButton billId={billId} label="Print Bill" className="w-full" />
							</div>
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
