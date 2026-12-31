"use client";

import { actions } from "astro:actions";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@components/ui/card";
import { useCart } from "@hooks/use-cart";
import { usePrintBill } from "@hooks/use-print-bill";
import { Category } from "@types";
import { User } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import CartList from "./pos/cart-list";
import type { CheckoutDialogData } from "./pos/checkout-dialog";
import { CheckoutDialog } from "./pos/checkout-dialog";
import { OrderTotals } from "./pos/order-totals";
import SearchPanel from "./pos/search-panel";

interface ServiceOrderFormProps {
	settings: { serviceChargePercentage: number; taxPercentage: number };
}

export function ServiceOrderForm({ settings }: ServiceOrderFormProps) {
	const [submitting, setSubmitting] = React.useState(false);
	const [dialogOpen, setDialogOpen] = React.useState(false);
	const { printBill: printBillFn, printing: isPrinting } = usePrintBill();

	const cart = useCart({ ...settings, serviceChargePercentage: 0 });

	const handleCheckout = () => {
		if (cart.items.length === 0) {
			toast.error("Add at least one item to the booking");
			return;
		}
		setDialogOpen(true);
	};

	const handleDialogSubmit = async (data: CheckoutDialogData) => {
		setDialogOpen(false);
		setSubmitting(true);
		try {
			const orderResult = await actions.createServiceOrder({
				category: cart.items[0].category,
				billMode: data.billMode,
				serviceChargePercentage: data.serviceChargePercentage,
				scheduledStart: data.scheduledStart,
				scheduledEnd: data.scheduledEnd,
				guestsCount: data.guestsCount,
				items: cart.items.map((item) => ({
					itemId: item.itemId,
					quantity: item.quantity,
					discountType: item.discountType,
					discountValue: item.discountValue,
					notes: item.notes,
				})),
			});

			if (orderResult.error) {
				toast.error(orderResult.error.message ?? "Failed to create booking");
				return;
			}

			const order = orderResult.data as { id: string };
			toast.success("Service booking created");

			// Generate a service bill for PAY_NOW orders so they can be printed.
			if (data.billMode.type === "walk_in" || data.billMode.type === "customer_buy") {
				const billResult = await actions.createServiceBill({ orderId: order.id });
				if (billResult.error) {
					toast.error(billResult.error.message ?? "Failed to generate bill");
				} else {
					const bill = billResult.data as { id: string };
					if (data.printBill) {
						printBillFn(bill.id);
					}
					toast.success(() => (
						<div className="flex h-full w-full">
							<div className="my-auto">Bill generated</div>
							<a className="ml-auto" href={`/bill/${bill.id}`} target="_blank">
								<Button variant="orange">View</Button>
							</a>
						</div>
					));
				}
			}

			cart.clear();
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Failed to create booking");
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
			{/* Left: Catalog */}
			<SearchPanel
				category={[Category.TOUR, Category.MASSAGE]}
				addToCart={cart.addToCart}
				cart={cart.items}
				clearCart={cart.clear}
			/>

			{/* Right: Booking */}
			<div className="space-y-4 lg:col-span-4">
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<User className="h-5 w-5" />
							Booking
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<CartList cart={cart} />
						<OrderTotals cart={cart.price} />

						<Button
							type="button"
							variant="orange"
							onClick={handleCheckout}
							disabled={submitting || cart.items.length === 0 || isPrinting}
							className="w-full"
						>
							{submitting ? "Processing..." : "Book"}
						</Button>


						<CheckoutDialog
							open={dialogOpen}
							onClose={() => setDialogOpen(false)}
							onSubmit={handleDialogSubmit}
							items={cart.items}
							price={cart.price}
							isService
							title="Booking Details"
							submitLabel="Confirm Booking"
						/>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
