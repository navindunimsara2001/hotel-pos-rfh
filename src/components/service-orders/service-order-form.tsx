"use client";

import { actions } from "astro:actions";
import { DiscountControls } from "@components/custom/discount-controls";
import { useQuery } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@components/ui/card";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { ScrollArea } from "@components/ui/scroll-area";
import { Switch } from "@components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@components/ui/tabs";
import { BillingMode, Category, DiscountType } from "@types";
import { resolveLineDiscount } from "@utils";
import { formatMoney } from "@utils/client";
import { Minus, Plus, Search, ShoppingCart, Trash2, User } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { LabeledSelect } from "../custom/form/labeled-select";
import { type CustomerSelection, UserSelector } from "../custom/user-selector";
import { BillPrintButton } from "../ui/bill-print-button";

interface CartItem {
	itemId: string;
	name: string;
	price: number;
	quantity: number;
	discountType: DiscountType;
	discountValue: number;
	notes: string;
}

export function ServiceOrderForm() {
	const [billingMode, setBillingMode] = React.useState<BillingMode>(BillingMode.PAY_NOW);
	const [customerSelection, setCustomerSelection] = React.useState<CustomerSelection | null>(null);
	const [walkIn, setWalkIn] = React.useState(true);
	const [itemSearch, setItemSearch] = React.useState("");
	const [cart, setCart] = React.useState<CartItem[]>([]);
	const [category, setCategory] = React.useState<Category>(Category.TOUR);
	const [scheduledStart, setScheduledStart] = React.useState<string>("");
	const [scheduledEnd, setScheduledEnd] = React.useState<string>("");
	const [guestsCount, setGuestsCount] = React.useState<number | undefined>(undefined);
	const [billId, setBillId] = React.useState<string | null>(null);
	const [submitting, setSubmitting] = React.useState(false);

	const catalogQuery = useQuery({
		key: "pos-service-catalog",
		load: actions.getCatalogItems,
		query: { where: { category }, limit: 30 },
	});

	const handleSubmit = async () => {
		if (cart.length === 0) {
			toast.error("Add at least one item to the booking");
			return;
		}

		if (billingMode === BillingMode.CHARGE_TO_ROOM && (!customerSelection || !customerSelection.stayId)) {
			toast.error("Please select a room/stay for charge to room bookings");
			return;
		}

		if (billingMode === BillingMode.PAY_NOW && !walkIn && (!customerSelection || !customerSelection.customerId)) {
			toast.error("Please select a customer or enable walk-in");
			return;
		}

		if (!scheduledStart) {
			toast.error("Scheduled start date/time is required for service bookings");
			return;
		}

		setSubmitting(true);
		try {
			const orderResult = await actions.createServiceOrder({
				category,
				billingMode,
				customerId: walkIn ? undefined : customerSelection?.customerId || undefined,
				stayId: customerSelection?.stayId || undefined,
				scheduledStart: new Date(scheduledStart),
				scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : undefined,
				guestsCount: guestsCount ?? undefined,
				items: cart.map((item) => ({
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
			if (billingMode === BillingMode.PAY_NOW) {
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
			setCustomerSelection(null);
			setBillingMode(BillingMode.PAY_NOW);
			setWalkIn(true);
			setScheduledStart("");
			setScheduledEnd("");
			setGuestsCount(undefined);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Failed to create booking");
		} finally {
			setSubmitting(false);
		}
	};

	const addToCart = (item: { id: string; name: string; price: number }) => {
		const existing = cart.find((c) => c.itemId === item.id);
		if (existing) {
			setCart(cart.map((c) => (c.itemId === item.id ? { ...c, quantity: c.quantity + 1 } : c)));
		} else {
			setCart([
				...cart,
				{
					itemId: item.id,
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

	const updateQuantity = (itemId: string, quantity: number) => {
		if (quantity < 1) return;
		setCart(cart.map((c) => (c.itemId === itemId ? { ...c, quantity } : c)));
	};

	const updateDiscount = (itemId: string, patch: Partial<Pick<CartItem, "discountType" | "discountValue">>) => {
		setCart(cart.map((c) => (c.itemId === itemId ? { ...c, ...patch } : c)));
	};

	const total = cart.reduce((sum, item) => sum + resolveLineDiscount(item.price, item.quantity, item).lineTotal, 0);

	const handleBillingModeChange = (value: BillingMode | null) => {
		if (value === null) return;
		setBillingMode(value);
		if (value !== BillingMode.CHARGE_TO_ROOM) {
			setCustomerSelection(null);
		}
	};

	const handleCustomerSelect = (result: CustomerSelection | null) => {
		setCustomerSelection(result);
	};

	const handleCategoryChange = (value: Category) => {
		setCategory(value);
		setCart([]);
	};

	const allItems = catalogQuery.items;
	const query = itemSearch.trim().toLowerCase();
	const compactQuery = query.replace(/[^a-z0-9]/g, "");
	const filteredItems = allItems.filter((item) => {
		const code = (item.code ?? "").toLowerCase();
		const compactCode = code.replace(/[^a-z0-9]/g, "");
		const itemNumber = code.split("-").pop() ?? "";
		return (
			!query ||
			item.name.toLowerCase().includes(query) ||
			code.includes(query) ||
			compactCode.includes(compactQuery) ||
			itemNumber.includes(query)
		);
	});
	const isLoading = catalogQuery.loading;
	const error = catalogQuery.error;

	const billingOptions = [
		{ value: BillingMode.PAY_NOW, label: "Pay Now" },
		{ value: BillingMode.CHARGE_TO_ROOM, label: "Charge to Room" },
	];

	return (
		<div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
			{/* Left: Catalog */}
			<div className="space-y-4 lg:col-span-7">
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<ShoppingCart className="h-5 w-5" />
							{category === Category.TOUR ? "Tour Items" : "Massage Items"}
						</CardTitle>
					</CardHeader>
					<CardContent>
						<Tabs value={category} onValueChange={handleCategoryChange}>
							<TabsList className="w-full">
								<TabsTrigger value={Category.TOUR}>Tour</TabsTrigger>
								<TabsTrigger value={Category.MASSAGE}>Massage</TabsTrigger>
							</TabsList>
							<TabsContent value={Category.TOUR} className="mt-4">
								<p className="text-sm text-muted-foreground">Tour items for checked-in guests and walk-ins.</p>
							</TabsContent>
							<TabsContent value={Category.MASSAGE} className="mt-4">
								<p className="text-sm text-muted-foreground">
									Massage appointments for checked-in guests and walk-ins.
								</p>
							</TabsContent>
						</Tabs>
						{isLoading && (
							<div className="flex items-center justify-center py-8 text-center text-sm text-muted-foreground">
								Loading catalog items...
							</div>
						)}
						{error && (
							<div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
								{error}
							</div>
						)}
						{!isLoading && !error && (
							<div className="space-y-2">
								<div className="relative mb-3 flex items-center">
									<Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
									<Input
										type="search"
										placeholder="Search items..."
										value={itemSearch}
										onChange={(e) => setItemSearch(e.target.value)}
										className="w-full max-w-sm pl-9"
									/>
								</div>
								{filteredItems.length === 0 ? (
									<div className="py-4 text-center text-sm text-muted-foreground">No service items found</div>
								) : (
									<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
										{filteredItems.map((item) => (
											<div
												key={item.id}
												className="flex flex-col gap-2 rounded-xl border border-teal-border bg-input/20 p-3 transition-all hover:border-orange-brand/50 hover:bg-accent/50"
											>
												{item.image ? (
													<img src={item.image} alt={item.name} className="mb-2 h-24 w-full rounded-md object-cover" />
												) : (
													<div className="mb-2 flex h-24 w-full items-center justify-center rounded-md border border-dashed bg-muted/50">
														<span className="text-center text-sm text-muted-foreground">No image set</span>
													</div>
												)}
												<div className="font-medium">{item.name}</div>
												<div className="text-sm text-muted-foreground">LKR {Number(item.price).toFixed(2)}</div>
												<Button type="button" onClick={() => addToCart(item)} className="w-full">
													<Plus className="mr-2 h-4 w-4" />
													Add
												</Button>
											</div>
										))}
									</div>
								)}
							</div>
						)}
					</CardContent>
				</Card>
			</div>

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
						<LabeledSelect
							label="Billing Mode"
							value={billingMode}
							onValueChange={handleBillingModeChange}
							options={billingOptions}
						/>

						{billingMode === BillingMode.PAY_NOW ? (
							<div className="flex items-center gap-2">
								<Switch checked={walkIn} onCheckedChange={setWalkIn} aria-label="Walk-in customer" />
								<Label htmlFor="walk-in" className="text-sm text-muted-foreground">
									Walk-in (no customer)
								</Label>
							</div>
						) : null}

						{(billingMode === BillingMode.CHARGE_TO_ROOM || (billingMode === BillingMode.PAY_NOW && !walkIn)) && (
							<UserSelector value={customerSelection} onChange={handleCustomerSelect} />
						)}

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
								{cart.length === 0 ? (
									<div className="py-4 text-center text-sm text-muted-foreground">No items added</div>
								) : (
									cart.map((item) => (
										<div key={item.itemId} className="space-y-2 rounded-md border border-teal-border p-2.5">
											<div className="flex items-center gap-2">
												<div className="min-w-0 flex-1">
													<div className="truncate text-sm font-medium">{item.name}</div>
													<div className="text-xs text-muted-foreground">
														LKR {item.price.toFixed(2)} each ·{" "}
														{formatMoney(resolveLineDiscount(item.price, item.quantity, item).lineTotal)}
													</div>
												</div>
												<div className="flex items-center gap-1">
													<Button
														type="button"
														variant="outline"
														size="icon-sm"
														onClick={() => updateQuantity(item.itemId, Math.max(1, item.quantity - 1))}
														className="p-1"
													>
														<Minus className="h-3 w-3" />
													</Button>
													<Input
														type="text"
														readOnly
														value={item.quantity}
														onChange={(e) => updateQuantity(item.itemId, Math.max(1, Number(e.target.value) || 1))}
														className="h-9 w-14 text-center text-sm"
													/>
													<Button
														type="button"
														variant="outline"
														size="icon-sm"
														onClick={() => updateQuantity(item.itemId, item.quantity + 1)}
														className="p-1"
													>
														<Plus className="h-3 w-3" />
													</Button>
													<Button
														type="button"
														variant="destructive"
														size="icon-sm"
														onClick={() => removeFromCart(item.itemId)}
														className="p-1"
													>
														<Trash2 className="h-3 w-3" />
													</Button>
												</div>
											</div>
											<DiscountControls
												label="Discount"
												type={item.discountType}
												value={item.discountValue}
												gross={item.price * item.quantity}
												onTypeChange={(discountType) => updateDiscount(item.itemId, { discountType })}
												onValueChange={(discountValue) => updateDiscount(item.itemId, { discountValue })}
											/>
										</div>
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
							disabled={
								submitting ||
								cart.length === 0 ||
								!scheduledStart ||
								(billingMode === BillingMode.CHARGE_TO_ROOM && (!customerSelection || !customerSelection.stayId)) ||
								(billingMode === BillingMode.PAY_NOW &&
									!walkIn &&
									(!customerSelection || !customerSelection.customerId))
							}
							className="w-full"
						>
							{submitting
								? "Processing..."
								: billingMode === BillingMode.CHARGE_TO_ROOM
									? "Charge to Room"
									: "Create Booking"}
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
