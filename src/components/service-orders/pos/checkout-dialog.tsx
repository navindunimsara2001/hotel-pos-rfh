"use client";

import type { CartItemType } from "@components/service-orders/pos/cart-item";
import { Button } from "@components/ui/button";
import { Checkbox } from "@components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@components/ui/dialog";
import { Field, FieldContent, FieldLabel } from "@components/ui/field";
import { Input } from "@components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@components/ui/input-group";
import { Label } from "@components/ui/label";
import type { BillMode } from "@dto/service-order.dto";
import type { CartPrice } from "@hooks/use-cart";
import { DiscountType, PaymentMethod } from "@types";
import { resolveLineDiscount, round2 } from "@utils";
import { formatMoney } from "@utils/client";
import { X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { LabeledSelect } from "../../custom/form/labeled-select";
import { BillModeSelect } from "./bill-mode-select";

export interface CheckoutDialogData {
	billMode: BillMode;
	scheduledStart: Date | undefined;
	scheduledEnd: Date | undefined;
	guestsCount: number | undefined;
	printBill: boolean;
	serviceChargePercentage: number | undefined;
}

interface CheckoutDialogProps {
	open: boolean;
	onClose: () => void;
	onSubmit: (data: CheckoutDialogData) => void;
	isService?: boolean;
	submitting?: boolean;
	title?: string;
	submitLabel?: string;
	items: CartItemType[];
	price: CartPrice;
}

const paymentMethodOptions = [
	{ value: PaymentMethod.CASH, label: "Cash" },
	{ value: PaymentMethod.CARD, label: "Card" },
	{ value: PaymentMethod.BANK_TRANSFER, label: "Bank Transfer" },
	{ value: PaymentMethod.ONLINE, label: "Online" },
	{ value: PaymentMethod.OTHER, label: "Other" },
];

const isPayNow = (
	billMode: BillMode | null,
): billMode is Extract<BillMode, { type: "walk_in" } | { type: "customer_buy" }> => {
	return billMode?.type === "walk_in" || billMode?.type === "customer_buy";
};

export function CheckoutDialog({
	open,
	onClose,
	onSubmit,
	isService = false,
	submitting = false,
	title = "Checkout",
	submitLabel = "Place Order",
	items,
	price,
}: CheckoutDialogProps) {
	const [billMode, setBillMode] = React.useState<BillMode | null>(null);
	const [printBill, setPrintBill] = React.useState<boolean>(true);
	const [serviceChargePercentage, setServiceChargePercentage] = React.useState<number | undefined>(undefined);
	const [scheduledStart, setScheduledStart] = React.useState<string>("");
	const [scheduledEnd, setScheduledEnd] = React.useState<string>("");
	const [guestsCount, setGuestsCount] = React.useState<number | undefined>(undefined);
	const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>(PaymentMethod.CASH);
	const [paymentRef, setPaymentRef] = React.useState("");


	const reset = () => {
		setBillMode(null);
		setScheduledStart("");
		setScheduledEnd("");
		setGuestsCount(undefined);
		setPaymentMethod(PaymentMethod.CASH);
		setPaymentRef("");
		setServiceChargePercentage(undefined);
		setPrintBill(true);
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		if (!billMode) {
			toast.error("Please complete the billing and customer selection.");
			return;
		}

		if (isService && !scheduledStart) {
			toast.error("Scheduled start date/time is required for service bookings");
			return;
		}

		// Attach payment details to pay-now orders (walk-in / customer buy).
		let finalBillMode = billMode;
		if (isPayNow(billMode)) {
			finalBillMode = {
				...billMode,
				paymentMethod,
				paymentRef: paymentRef.trim() || undefined,
			};
		}

		onSubmit({
			billMode: finalBillMode,
			scheduledStart: scheduledStart ? new Date(scheduledStart) : undefined,
			scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : undefined,
			guestsCount: guestsCount ?? undefined,
			printBill,
			serviceChargePercentage,
		});

		// Clear service order states after submit so the dialog opens fresh next time.
    reset();
	};

	// Service charge only applies to dining orders. For service bookings it is always 0.
	const effectiveServiceChargePercent = React.useMemo(
		() => (isService || billMode?.type === "room_charge" ? 0 : (serviceChargePercentage ?? price.serviceChargePercent)),
		[isService, serviceChargePercentage, price.serviceChargePercent, billMode?.type],
	);

	const serviceCharge = React.useMemo(
		() => round2((price.subtotal * effectiveServiceChargePercent) / 100),
		[price.subtotal, effectiveServiceChargePercent],
	);

	const taxAmount = React.useMemo(
		() => round2(((price.subtotal + serviceCharge) * price.taxPercent) / 100),
		[price.subtotal, serviceCharge, price.taxPercent],
	);

	const grandTotal = React.useMemo(
		() => round2(price.subtotal + serviceCharge + taxAmount),
		[price.subtotal, serviceCharge, taxAmount],
  );

  const handleClose = () => {
    reset();
    onClose()
	}


	return (
		<Dialog open={open} onOpenChange={handleClose}>
			<DialogContent className="p-0 sm:max-w-[720px]">
				<DialogHeader className="p-6 pb-0">
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>
						Confirm billing, payment, and scheduling details before placing the order.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-2">
						{/* Left: Order summary */}
						<div className="space-y-4">
							<div className="flex items-center gap-2 border-b pb-2">
								<Label className="text-sm font-semibold">Order Summary</Label>
							</div>

							<div className="max-h-[420px] space-y-2 overflow-y-auto pr-2">
								<Label className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Items</Label>
								{items.length === 0 ? (
									<div className="py-4 text-center text-sm text-muted-foreground">No items added</div>
								) : (
									items.map((item) => (
										<div
											key={item.itemId}
											className="flex items-baseline justify-between gap-2 border-b pb-1 text-sm last:border-b-0"
										>
											<div className="min-w-0 flex-1">
												<div className="truncate font-medium">{item.name}</div>
												<div className="text-xs text-muted-foreground">
													{item.quantity} × {formatMoney(item.price)}{" "}
													{item.discountValue > 0 && (
														<>
															{"- "}
															<span className="text-destructive">
																{`(${item.discountType === DiscountType.AMOUNT ? "LKR " : ""}${item.discountValue}${item.discountType === DiscountType.AMOUNT ? "" : "%"})`}
															</span>
														</>
													)}
												</div>
											</div>
											<span className="w-[80px] text-right font-medium">
												{formatMoney(resolveLineDiscount(item.price, item.quantity, item).lineTotal)}
											</span>
										</div>
									))
								)}
							</div>

							<div className="space-y-1 border-t pt-3">
								<div className="flex justify-between text-sm">
									<span>Subtotal</span>
									<span>{formatMoney(price.subtotal)}</span>
								</div>
								{!isService && effectiveServiceChargePercent > 0 && (
									<div className="flex justify-between text-sm">
										<span>Service Charge ({effectiveServiceChargePercent}%)</span>
										<span>{formatMoney(serviceCharge)}</span>
									</div>
								)}
								<div className="flex justify-between text-sm">
									<span>Tax ({price.taxPercent}%)</span>
									<span>{formatMoney(taxAmount)}</span>
								</div>
								<div className="flex justify-between text-sm font-medium">
									<span>Total</span>
									<span>{formatMoney(grandTotal)}</span>
								</div>
							</div>

							{!isService && (
								<div className="space-y-2">
									<Label>Service Charge % (optional override)</Label>
									<InputGroup>
										<InputGroupInput
											type="number"
											min="0"
											max="100"
											step="0.01"
											value={serviceChargePercentage ?? ""}
											onChange={(e) => {
												const value = Number(e.target.value);
												if (value >= 0 && value < 1000) {
													setServiceChargePercentage(value);
												}
											}}
											className="h-8"
											autoFocus={false}
											disabled={!billMode || billMode?.type === "room_charge"}
											placeholder={String(price.serviceChargePercent)}
										/>
										<InputGroupAddon align="inline-end">
											<InputGroupButton variant="destructive" onClick={() => setServiceChargePercentage(undefined)}>
												<X />
											</InputGroupButton>
										</InputGroupAddon>
									</InputGroup>
								</div>
							)}

							<Field orientation="horizontal">
								<Checkbox
									id="print-bill-checkbox"
									name="print-bill-checkbox"
									checked={printBill}
									onCheckedChange={setPrintBill}
								/>
								<FieldContent>
									<FieldLabel htmlFor="print-bill-checkbox">Print Bill for transaction</FieldLabel>
								</FieldContent>
							</Field>
						</div>

						{/* Right: Checkout info */}
						<div className="space-y-5">
							{isService && (
								<>
									<div className="space-y-2">
										<Label>Scheduled Start</Label>
										<Input
											type="datetime-local"
											value={scheduledStart}
											onChange={(e) => setScheduledStart(e.target.value)}
											className="h-8"
											required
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
								</>
							)}

							<BillModeSelect value={billMode} onChange={setBillMode} />
							{isPayNow(billMode) && (
								<div className="space-y-2">
									<LabeledSelect
										label="Payment Method"
										value={paymentMethod}
										onValueChange={setPaymentMethod}
										options={paymentMethodOptions}
									/>

									<Label>Payment Reference (optional)</Label>
									<Input
										placeholder="Transaction or reference number"
										value={paymentRef}
										onChange={(e) => setPaymentRef(e.target.value)}
										className="h-8"
									/>
								</div>
							)}
						</div>
					</div>
					<DialogFooter className="mx-4 mt-4 flex border-t py-2">
						<Button type="button" variant="outline" onClick={handleClose}>
							Cancel
						</Button>
						<div className="grow" />
						<Button type="submit" variant="orange" disabled={submitting || !billMode}>
							{submitting ? "Processing..." : submitLabel}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
