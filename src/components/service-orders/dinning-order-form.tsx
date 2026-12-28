"use client";

import { actions } from "astro:actions";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@components/ui/card";
import { Label } from "@components/ui/label";
import { ScrollArea } from "@components/ui/scroll-area";
import { BillingMode, type CatalogItem, Category, DiscountType } from "@types";
import { resolveLineDiscount } from "@utils";
import { User } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { BillPrintButton } from "../ui/bill-print-button";
import { type BillingCustomerSelection, BillingCustomerSelector } from "./pos/billing-customer-selector";
import CartItem, { type CartItemType } from "./pos/cart-item";
import SearchPanel from "./pos/search-panel";

export function PosOrderForm() {
	const [billingSelection, setBillingSelection] = React.useState<BillingCustomerSelection>({
		billingMode: BillingMode.CHARGE_TO_ROOM,
		customerSelection: null,
		walkIn: false,
		valid: true,
	});
	const [cart, setCart] = React.useState<CartItemType[]>([]);
	const [billId, setBillId] = React.useState<string | null>(null);
	const [submitting, setSubmitting] = React.useState(false);

	const handleSubmit = async () => {
		if (cart.length === 0) {
			toast.error("Add at least one item to the order");
			return;
		}

		if (!billingSelection.valid) {
			toast.error("Please complete the billing and customer selection.");
			return;
		}

		setSubmitting(true);
		try {
			const orderResult = await actions.createServiceOrder({
				category: Category.DINING,
				billingMode: billingSelection.billingMode,
				customerId: billingSelection.walkIn ? undefined : billingSelection.customerSelection?.customerId || undefined,
				stayId: billingSelection.customerSelection?.stayId || undefined,
				items: cart.map((item) => ({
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
			if (billingSelection.billingMode === BillingMode.PAY_NOW) {
				const billResult = await actions.createServiceBill({ orderId: order.id });
				if (billResult.error) {
					toast.error(billResult.error.message ?? "Failed to generate bill");
				} else {
					const bill = billResult.data as { id: string };
					setBillId(bill.id);
					toast.success("Bill generated");
				}
			}

			setCart([]);
			setBillingSelection({ billingMode: BillingMode.PAY_NOW, customerSelection: null, walkIn: true, valid: true });
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Failed to create order");
		} finally {
			setSubmitting(false);
		}
	};

	const addToCart = (item: CatalogItem) => {
		const existing = cart.find((c) => c.itemId === item.id);
		if (billId) {
			setBillId(null);
		}

		if (existing) {
			setCart(cart.map((c) => (c.itemId === item.id ? { ...c, quantity: c.quantity + 1 } : c)));
		} else {
			setCart([
				...cart,
				{
					itemId: item.id,
					category: item.category as Category,
					name: item.name,
					price: Number(item.price),
					quantity: 1,
					discountType: DiscountType.AMOUNT,
					discountValue: 0,
					notes: "",
				},
			]);
		}
	};

	const removeFromCart = (itemId: string) => {
		setCart(cart.filter((c) => c.itemId !== itemId));
	};

	const updateItem = (
		itemId: string,
		patch: Partial<Pick<CartItemType, "discountType" | "discountValue" | "quantity">>,
	) => {
		setCart(cart.map((c) => (c.itemId === itemId ? { ...c, ...patch } : c)));
	};

	const total = cart.reduce((sum, item) => sum + resolveLineDiscount(item.price, item.quantity, item).lineTotal, 0);

	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
			{/* Left: Catalog */}
			<SearchPanel
				category={Category.DINING}
				addToCart={addToCart}
				cart={cart}
				clearCart={() => setCart([])}
				showCode
			/>

			{/* Right: Order */}
			<div className="space-y-4 lg:col-span-5">
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<User className="h-5 w-5" />
							Order
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<BillingCustomerSelector value={billingSelection} onChange={setBillingSelection} />

						<div className="space-y-2 overflow-clip">
							<Label>Items</Label>
							<ScrollArea className="max-h-60 w-full overflow-y-scroll">
								{cart.length === 0 ? (
									<div className="py-4 text-center text-sm text-muted-foreground">No items added</div>
								) : (
									cart.map((item) => (
										<CartItem
											key={item.itemId}
											item={item}
											onChange={(v) => {
												updateItem(item.itemId, v);
											}}
											onRemove={() => removeFromCart(item.itemId)}
										/>
									))
								)}
							</ScrollArea>
						</div>

						<div className="space-y-1 border-t pt-3">
							<div className="flex justify-between text-sm">
								<span>Subtotal</span>
								<span>LKR {total.toFixed(2)}</span>
							</div>
							<div className="flex justify-between text-sm font-medium">
								<span>Total</span>
								<span>LKR {total.toFixed(2)}</span>
							</div>
						</div>

						<Button
							type="button"
							variant="orange"
							onClick={handleSubmit}
							disabled={submitting || cart.length === 0 || !billingSelection.valid}
							className="w-full"
						>
							{submitting
								? "Processing..."
								: billingSelection.billingMode === BillingMode.CHARGE_TO_ROOM
									? "Charge to Room"
									: "Create Order"}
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
