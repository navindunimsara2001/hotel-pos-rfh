"use client";

import { actions } from "astro:actions";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@components/ui/card";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { ScrollArea } from "@components/ui/scroll-area";
import type { BillMode } from "@dto/service-order.dto";
import { useCart } from "@hooks/use-cart";
import { Category } from "@types";
import { User } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { BillPrintButton } from "../ui/bill-print-button";
import { BillModeSelect } from "./pos/bill-mode-select";
import CartItem from "./pos/cart-item";
import { OrderTotals } from "./pos/order-totals";
import SearchPanel from "./pos/search-panel";

interface ServiceOrderFormProps {
	settings: { serviceChargePercentage: number; taxPercentage: number };
}

export function ServiceOrderForm({ settings }: ServiceOrderFormProps) {
	const [billMode, setBillMode] = React.useState<BillMode | null>(null);
	const [scheduledStart, setScheduledStart] = React.useState<string>("");
	const [scheduledEnd, setScheduledEnd] = React.useState<string>("");
	const [guestsCount, setGuestsCount] = React.useState<number | undefined>(undefined);
	const [billId, setBillId] = React.useState<string | null>(null);
	const [submitting, setSubmitting] = React.useState(false);

	const cart = useCart(settings);

	const handleSubmit = async () => {
		if (cart.items.length === 0) {
			toast.error("Add at least one item to the booking");
			return;
		}

		if (!billMode) {
			toast.error("Please complete the billing and customer selection.");
			return;
		}

		if (!scheduledStart) {
			toast.error("Scheduled start date/time is required for service bookings");
			return;
		}

		setSubmitting(true);
		try {
			const orderResult = await actions.createServiceOrder({
				category: cart.items[0].category,
				billMode: billMode,
				scheduledStart: new Date(scheduledStart),
				scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : undefined,
				guestsCount: guestsCount ?? undefined,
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
			setScheduledStart("");
			setScheduledEnd("");
			setGuestsCount(undefined);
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
			<div className="space-y-4 lg:col-span-5">
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<User className="h-5 w-5" />
							Booking
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<BillModeSelect value={billMode} onChange={setBillMode} />

						<div className="space-y-2">
							<Label>Scheduled Start</Label>
							<Input
								type="datetime-local"
								value={scheduledStart}
								onChange={(e) => setScheduledStart(e.target.value)}
								className="h-8"
							/>
						</div>

						<div className="space-y-2">
							<Label>Scheduled End (optional)</Label>
							<Input
								type="datetime-local"
								value={scheduledEnd}
								onChange={(e) => setScheduledEnd(e.target.value)}
								className="h-8"
							/>
						</div>

						<div className="space-y-2">
							<Label>Guests Count</Label>
							<Input
								type="number"
								min="1"
								value={guestsCount ?? ""}
								onChange={(e) => setGuestsCount(Number(e.target.value) || undefined)}
								className="h-8"
							/>
						</div>

						<div className="space-y-2">
							<Label>Items</Label>
							<ScrollArea className="max-h-96 w-full">
								{cart.items.length === 0 ? (
									<div className="py-4 text-center text-sm text-muted-foreground">No items added</div>
								) : (
									cart.items.map((item) => (
										<CartItem
											key={item.itemId}
											item={item}
											onChange={(v) => {
												cart.updateItem(item.itemId, v);
											}}
											onRemove={() => cart.removeFromCart(item.itemId)}
										/>
									))
								)}
							</ScrollArea>
						</div>

						<OrderTotals cart={cart.price} />

						<Button
							type="button"
							variant="orange"
							onClick={handleSubmit}
							disabled={submitting || cart.items.length === 0 || !scheduledStart || !billMode}
							className="w-full"
						>
							{submitting ? "Processing..." : billMode?.type === "room_charge" ? "Charge to Room" : "Create Booking"}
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
