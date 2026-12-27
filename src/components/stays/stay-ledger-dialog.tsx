"use client";

import { actions } from "astro:actions";
import { DiscountControls } from "@components/custom/discount-controls";
import { StatusBadge } from "@components/custom/status-badge";
import { useInvalidateQuery } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@components/ui/dialog";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import type { StayLedger, StayLedgerLine } from "@services/stay-ledger.service";
import { DiscountType } from "@types";
import { Pencil, ReceiptText, RotateCcw, Trash2 } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { BillPrintButton } from "../ui/bill-print-button";
import { formatMoney } from "@utils/client";

interface StayLedgerDialogProps {
	stay: { id: string; guestName: string; roomNumber: string; status: string } | null;
	onClose: () => void;
}

type EditState = {
	lineId: string;
	quantity: number;
	discountType: DiscountType;
	discountValue: number;
};

export function StayLedgerDialog({ stay, onClose }: StayLedgerDialogProps) {
	const [ledger, setLedger] = React.useState<StayLedger | null>(null);
	const [loading, setLoading] = React.useState(false);
	const [edit, setEdit] = React.useState<EditState | null>(null);
	const [roomChargeEdit, setRoomChargeEdit] = React.useState<{ amount: string; reason: string } | null>(null);
	const [busy, setBusy] = React.useState(false);

	const invalidateStay = useInvalidateQuery("stay");

	const load = React.useCallback(async () => {
		if (!stay) return;
		setLoading(true);
		try {
			const result = await actions.getStayLedger({ id: stay.id });
			if (result.error) {
				toast.error(result.error.message ?? "Failed to load guest bill");
			} else {
				setLedger(result.data as unknown as StayLedger);
			}
		} finally {
			setLoading(false);
		}
	}, [stay]);

	React.useEffect(() => {
		if (stay) void load();
		else setLedger(null);
	}, [stay, load]);

	const handleRemove = async (line: StayLedgerLine) => {
		if (!line.orderId || !line.orderItemId) return;
		if (!window.confirm(`Remove "${line.description}" from this guest's bill?`)) return;
		setBusy(true);
		try {
			const result = await actions.cancelServiceOrderItem({ id: line.orderId, itemId: line.orderItemId });
			if (result.error) toast.error(result.error.message ?? "Could not remove item");
			else {
				toast.success("Item removed from bill");
				await Promise.all([load(), invalidateStay()]);
			}
		} finally {
			setBusy(false);
		}
	};

	const handleSaveEdit = async (line: StayLedgerLine) => {
		if (!edit || !line.orderId || !line.orderItemId) return;
		setBusy(true);
		try {
			const result = await actions.updateOrderItem({
				id: line.orderId,
				itemId: line.orderItemId,
				quantity: edit.quantity,
				discountType: edit.discountType,
				discountValue: edit.discountValue,
			});
			if (result.error) toast.error(result.error.message ?? "Could not update item");
			else {
				toast.success("Bill item updated");
				setEdit(null);
				await Promise.all([load(), invalidateStay()]);
			}
		} finally {
			setBusy(false);
		}
	};

	const handleSaveRoomCharge = async () => {
		if (!stay || !roomChargeEdit) return;
		const amount = Number(roomChargeEdit.amount);
		if (!Number.isFinite(amount) || amount < 0) return;
		setBusy(true);
		try {
			const result = await actions.changeRoomCharge({
				id: stay.id,
				amount,
				reason: roomChargeEdit.reason.trim() || "Corrected during stay",
			});
			if (result.error) toast.error(result.error.message ?? "Could not update room charge");
			else {
				toast.success("Room charge updated");
				setRoomChargeEdit(null);
				await Promise.all([load(), invalidateStay()]);
			}
		} finally {
			setBusy(false);
		}
	};

	const handleVoidAndReissue = async () => {
		if (!ledger?.activeBillId) return;
		if (
			!window.confirm(
				"Void this stay bill and reopen the stay for corrections? You can then edit or remove items and check out again to issue a new bill.",
			)
		) {
			return;
		}
		setBusy(true);
		try {
			const result = await actions.voidBill({ billId: ledger.activeBillId });
			if (result.error) toast.error(result.error.message ?? "Could not void bill");
			else {
				toast.success("Bill voided and stay reopened for correction");
				await Promise.all([load(), invalidateStay()]);
			}
		} finally {
			setBusy(false);
		}
	};

	const servicesTotal = ledger
		? ledger.lines.filter((line) => line.category !== "ROOM").reduce((sum, line) => sum + line.lineTotal, 0)
		: 0;

	return (
		<Dialog open={!!stay} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<ReceiptText className="size-5 text-[var(--teal-ink)]" />
						Guest Bill &amp; Spending
					</DialogTitle>
					<DialogDescription>
						{ledger
							? `${ledger.guestName} · Room ${ledger.roomNumber} · Checked in ${new Date(ledger.checkInAt).toLocaleDateString()}`
							: "Loading guest bill…"}
					</DialogDescription>
				</DialogHeader>

				{loading || !ledger ? (
					<p className="py-10 text-center text-sm text-muted-foreground">Loading guest bill…</p>
				) : (
					<div className="space-y-6">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<StatusBadge value={ledger.status} />
							{ledger.canEdit ? (
								<span className="text-sm text-muted-foreground">Live running bill · settled at checkout</span>
							) : (
								ledger.activeBillId && (
									<Button variant="destructive" size="sm" onClick={handleVoidAndReissue} disabled={busy}>
										<RotateCcw />
										Void &amp; Re-issue Bill
									</Button>
								)
							)}
						</div>

						<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
							<div className="rounded-xl border border-teal-border bg-input/20 p-3">
								<Label className="text-xs text-muted-foreground">Room Charge</Label>
								<p className="mt-1 font-heading text-lg font-semibold">{formatMoney(ledger.roomChargeTotal)}</p>
								{ledger.canEdit ? (
									<Button
										variant="ghost"
										size="xs"
										className="mt-1 px-0 text-[var(--teal-ink)]"
										onClick={() => setRoomChargeEdit({ amount: String(ledger.roomChargeTotal), reason: "" })}
									>
										<Pencil className="size-3" /> Change
									</Button>
								) : null}
							</div>
							<div className="rounded-xl border border-teal-border bg-input/20 p-3">
								<Label className="text-xs text-muted-foreground">Services</Label>
								<p className="mt-1 font-heading text-lg font-semibold">{formatMoney(servicesTotal)}</p>
							</div>
							<div className="rounded-xl border border-teal-border bg-input/20 p-3">
								<Label className="text-xs text-muted-foreground">Advances / Paid</Label>
								<p className="mt-1 font-heading text-lg font-semibold">{formatMoney(ledger.amountPaid)}</p>
							</div>
							<div className="rounded-xl border border-orange-brand/35 bg-orange-brand/15 p-3">
								<Label className="text-xs text-muted-foreground">Balance Due</Label>
								<p className="mt-1 font-heading text-lg font-semibold text-orange-ink">
									{formatMoney(ledger.balanceDue)}
								</p>
							</div>
						</div>

						{roomChargeEdit && ledger.canEdit && (
							<div className="space-y-2 rounded-xl border border-teal-border bg-card p-3">
								<Label className="text-sm font-semibold">Change Room Charge</Label>
								<div className="flex flex-wrap items-end gap-2">
									<div className="space-y-1">
										<Label className="text-xs text-muted-foreground">New amount (LKR)</Label>
										<Input
											type="number"
											min="0"
											step="0.01"
											value={roomChargeEdit.amount}
											onChange={(e) => setRoomChargeEdit({ ...roomChargeEdit, amount: e.target.value })}
											className="w-36"
										/>
									</div>
									<div className="min-w-48 flex-1 space-y-1">
										<Label className="text-xs text-muted-foreground">Reason</Label>
										<Input
											value={roomChargeEdit.reason}
											placeholder="e.g. Extended 2 nights"
											onChange={(e) => setRoomChargeEdit({ ...roomChargeEdit, reason: e.target.value })}
										/>
									</div>
									<Button size="sm" variant="orange" onClick={handleSaveRoomCharge} disabled={busy}>
										Save
									</Button>
									<Button size="sm" variant="outline" onClick={() => setRoomChargeEdit(null)}>
										Cancel
									</Button>
								</div>
							</div>
						)}

						<div className="space-y-2">
							<h3 className="text-sm font-semibold">Itemized Charges</h3>
							<div className="overflow-x-auto rounded-xl border border-teal-border">
								<table className="w-full text-sm">
									<thead className="bg-primary/[0.06] text-xs font-semibold tracking-wide text-muted-foreground uppercase">
										<tr>
											<th className="px-3 py-2.5 text-left">Item</th>
											<th className="px-3 py-2.5 text-right">Qty</th>
											<th className="px-3 py-2.5 text-right">Unit Price</th>
											<th className="px-3 py-2.5 text-right">Discount</th>
											<th className="px-3 py-2.5 text-right">Total</th>
											{ledger.canEdit ? <th className="px-3 py-2.5 text-right">Actions</th> : null}
										</tr>
									</thead>
									<tbody>
										{ledger.lines.map((line) => (
											<React.Fragment key={`${line.source}-${line.id}`}>
												<tr className="border-t border-border/60 hover:bg-accent/30">
													<td className="px-3 py-2.5">
														<div className="font-medium">{line.description}</div>
														<div className="text-xs text-muted-foreground">{line.category}</div>
														{edit?.lineId === line.id ? (
															<div className="mt-2 space-y-2 rounded-lg border border-teal-border bg-card p-2.5">
																<div className="flex items-center gap-2">
																	<Label className="text-xs">Qty</Label>
																	<Input
																		type="number"
																		min="1"
																		value={edit.quantity}
																		onChange={(e) =>
																			setEdit({ ...edit, quantity: Math.max(1, Number(e.target.value) || 1) })
																		}
																		className="h-8 w-20"
																	/>
																</div>
																<DiscountControls
																	label="Discount"
																	type={edit.discountType}
																	value={edit.discountValue}
																	gross={line.unitPrice * edit.quantity}
																	onTypeChange={(discountType) => setEdit({ ...edit, discountType })}
																	onValueChange={(discountValue) => setEdit({ ...edit, discountValue })}
																/>
																<div className="flex gap-2">
																	<Button
																		size="sm"
																		variant="orange"
																		onClick={() => handleSaveEdit(line)}
																		disabled={busy}
																	>
																		Save
																	</Button>
																	<Button size="sm" variant="outline" onClick={() => setEdit(null)}>
																		Cancel
																	</Button>
																</div>
															</div>
														) : null}
													</td>
													<td className="px-3 py-2.5 text-right tabular-nums">{line.quantity}</td>
													<td className="px-3 py-2.5 text-right tabular-nums">{formatMoney(line.unitPrice)}</td>
													<td className="px-3 py-2.5 text-right text-muted-foreground tabular-nums">
														{line.discountAmount > 0
															? `${line.discountType === DiscountType.PERCENT ? `${line.discountValue}% ` : ""}- ${formatMoney(line.discountAmount)}`
															: "—"}
													</td>
													<td className="px-3 py-2.5 text-right font-medium tabular-nums">
														{formatMoney(line.lineTotal)}
													</td>
													{ledger.canEdit ? (
														<td className="px-3 py-2.5 text-right">
															{line.editable ? (
																<div className="flex justify-end gap-1">
																	<Button
																		variant="ghost"
																		size="icon-sm"
																		title="Edit item"
																		onClick={() =>
																			setEdit({
																				lineId: line.id,
																				quantity: line.quantity,
																				discountType: line.discountType ?? DiscountType.AMOUNT,
																				discountValue: line.discountValue ?? line.discountAmount,
																			})
																		}
																	>
																		<Pencil />
																	</Button>
																	<Button
																		variant="destructive"
																		size="icon-sm"
																		title="Remove item"
																		disabled={busy}
																		onClick={() => handleRemove(line)}
																	>
																		<Trash2 />
																	</Button>
																</div>
															) : (
																<span className="text-xs text-muted-foreground">Room</span>
															)}
														</td>
													) : null}
												</tr>
											</React.Fragment>
										))}
									</tbody>
								</table>
							</div>
						</div>

						<div className="grid gap-4 md:grid-cols-2">
							<div className="rounded-xl border border-teal-border bg-card p-4">
								<h3 className="mb-2 text-sm font-semibold">Spending by Category</h3>
								{ledger.byCategory.length === 0 ? (
									<p className="text-sm text-muted-foreground">No service charges yet</p>
								) : (
									<div className="space-y-1.5">
										{ledger.byCategory.map((entry) => (
											<div key={entry.category} className="flex justify-between text-sm">
												<span className="text-muted-foreground">
													{entry.category.charAt(0) + entry.category.slice(1).toLowerCase()} ({entry.count})
												</span>
												<span className="font-medium tabular-nums">{formatMoney(entry.total)}</span>
											</div>
										))}
									</div>
								)}
								<div className="mt-3 space-y-1 border-t pt-2 text-sm">
									<div className="flex justify-between">
										<span className="text-muted-foreground">Subtotal</span>
										<span className="tabular-nums">{formatMoney(ledger.subtotal)}</span>
									</div>
									<div className="flex justify-between">
										<span className="text-muted-foreground">Service charge ({ledger.serviceChargePercent}%)</span>
										<span className="tabular-nums">{formatMoney(ledger.serviceCharge)}</span>
									</div>
									<div className="flex justify-between">
										<span className="text-muted-foreground">Tax ({ledger.taxPercent}%)</span>
										<span className="tabular-nums">{formatMoney(ledger.taxAmount)}</span>
									</div>
									<div className="flex justify-between font-semibold">
										<span>Grand Total</span>
										<span className="tabular-nums">{formatMoney(ledger.grandTotal)}</span>
									</div>
									<div className="flex justify-between">
										<span className="text-muted-foreground">Advances / Paid</span>
										<span className="tabular-nums">- {formatMoney(ledger.amountPaid)}</span>
									</div>
									<div className="flex justify-between font-semibold text-orange-ink">
										<span>Balance Due</span>
										<span className="tabular-nums">{formatMoney(ledger.balanceDue)}</span>
									</div>
								</div>
							</div>

							<div className="rounded-xl border border-teal-border bg-card p-4">
								<h3 className="mb-2 text-sm font-semibold">Bills &amp; Room Charge History</h3>
								{ledger.bills.length === 0 ? (
									<p className="text-sm text-muted-foreground">No stay bill issued yet</p>
								) : (
									<div className="space-y-2">
										{ledger.bills.map((bill) => (
											<div key={bill.id} className="flex items-center justify-between gap-2 rounded-lg border p-2.5">
												<div>
													<p className="text-sm font-medium">{bill.billNo}</p>
													<p className="text-xs text-muted-foreground">
														{formatMoney(bill.grandTotal)} · {bill.status}
													</p>
												</div>
												{bill.status !== "VOID" && <BillPrintButton billId={bill.id} label="Print" />}
											</div>
										))}
									</div>
								)}
								{ledger.roomChargeHistory.length > 0 && (
									<div className="mt-4 space-y-1.5 border-t pt-3">
										<p className="text-xs font-semibold text-muted-foreground uppercase">Room Charge Changes</p>
										{ledger.roomChargeHistory.map((entry) => (
											<div
												key={`${new Date(entry.changedAt).getTime()}-${entry.newAmount}`}
												className="flex justify-between text-xs"
											>
												<span className="text-muted-foreground">{entry.reason ?? "Room charge"}</span>
												<span className="font-medium tabular-nums">
													{entry.previousAmount === null ? "" : `${formatMoney(entry.previousAmount)} → `}
													{formatMoney(entry.newAmount)}
												</span>
											</div>
										))}
									</div>
								)}
							</div>
						</div>

						{ledger.canEdit && (
							<p className="rounded-lg border border-teal-border bg-primary/10 px-3 py-2 text-xs text-[var(--teal-ink)]">
								This guest is still in-house. Edits here update their running charges immediately; the final bill is
								created at checkout.
							</p>
						)}
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}
