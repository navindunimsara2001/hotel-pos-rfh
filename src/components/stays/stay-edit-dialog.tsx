"use client";

import { actions } from "astro:actions";
import { useMutation } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@components/ui/dialog";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import type { Customer, Stay } from "@types";
import * as React from "react";
import { toast } from "sonner";

interface StayEditDialogProps {
	stay: Stay | null;
	onClose: () => void;
}

type GuestFormState = {
	fullName: string;
	phone: string;
	email: string;
	nicPassport: string;
	nationality: string;
	address: string;
	roomNumber: string;
	expectedCheckOutDate: string;
	externalReservationRef: string;
	notes: string;
};

const emptyForm: GuestFormState = {
	fullName: "",
	phone: "",
	email: "",
	nicPassport: "",
	nationality: "",
	address: "",
	roomNumber: "",
	expectedCheckOutDate: "",
	externalReservationRef: "",
	notes: "",
};

const toDateInput = (value?: Date | string | null): string => {
	if (!value) return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

export function StayEditDialog({ stay, onClose }: StayEditDialogProps) {
	const [form, setForm] = React.useState<GuestFormState>(emptyForm);
	const [loading, setLoading] = React.useState(false);
	const [submitting, setSubmitting] = React.useState(false);

	const updateStayCustomer = useMutation({
		key: "stay",
		mutate: actions.updateStayCustomer,
		onSuccess: () => {
			toast.success("Guest details updated");
			onClose();
		},
		onError: (error) => {
			toast.error(error instanceof Error ? error.message : "Failed to update guest details");
		},
	});

	React.useEffect(() => {
		if (!stay) return;
		let cancelled = false;
		setLoading(true);
		actions
			.getCustomerById({ id: stay.customerId })
			.then((result) => {
				if (cancelled) return;
				if (result.error || !result.data) {
					toast.error("Could not load guest profile");
					setLoading(false);
					return;
				}
				const customer = result.data as Customer;
				setForm({
					fullName: customer.fullName,
					phone: customer.phone,
					email: customer.email,
					nicPassport: customer.nicPassport,
					nationality: customer.nationality,
					address: customer.address,
					roomNumber: stay.roomNumber,
					expectedCheckOutDate: toDateInput(stay.expectedCheckOutDate),
					externalReservationRef: stay.externalReservationRef ?? "",
					notes: stay.notes ?? "",
				});
				setLoading(false);
			})
			.catch(() => {
				if (!cancelled) {
					toast.error("Could not load guest profile");
					setLoading(false);
				}
			});
		return () => {
			cancelled = true;
		};
	}, [stay]);

	const setField = (key: keyof GuestFormState, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

	const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (!stay || !form.fullName.trim()) return;
		setSubmitting(true);
		try {
			await updateStayCustomer({
				stayId: stay.id,
				fullName: form.fullName.trim(),
				phone: form.phone.trim(),
				email: form.email.trim(),
				nicPassport: form.nicPassport.trim(),
				nationality: form.nationality.trim(),
				address: form.address.trim(),
				roomNumber: form.roomNumber.trim() || undefined,
				expectedCheckOutDate: form.expectedCheckOutDate ? new Date(`${form.expectedCheckOutDate}T12:00:00`) : undefined,
				externalReservationRef: form.externalReservationRef.trim() || undefined,
				notes: form.notes.trim() || undefined,
			});
		} catch {
			// Error toasted by useMutation.
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<Dialog open={!!stay} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-h-[90vh] sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>Edit In-House Guest</DialogTitle>
					<DialogDescription>
						Update the guest's profile and stay details. The guest name shown on the room, checkout, and bill will stay
						in sync.
					</DialogDescription>
				</DialogHeader>
				{loading ? (
					<p className="py-8 text-center text-sm text-muted-foreground">Loading guest details…</p>
				) : (
					<form onSubmit={handleSubmit} className="space-y-4">
						<div className="grid gap-4 sm:grid-cols-2">
							<div className="space-y-1.5 sm:col-span-2">
								<Label htmlFor="stay-guest-name">Full Name *</Label>
								<Input
									id="stay-guest-name"
									required
									value={form.fullName}
									onChange={(e) => setField("fullName", e.target.value)}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="stay-guest-phone">Phone</Label>
								<Input id="stay-guest-phone" value={form.phone} onChange={(e) => setField("phone", e.target.value)} />
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="stay-guest-email">Email</Label>
								<Input
									id="stay-guest-email"
									type="email"
									value={form.email}
									onChange={(e) => setField("email", e.target.value)}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="stay-guest-nic">NIC / Passport</Label>
								<Input
									id="stay-guest-nic"
									value={form.nicPassport}
									onChange={(e) => setField("nicPassport", e.target.value)}
								/>
							</div>
							<div className="space-y-1.5">
								<Label htmlFor="stay-guest-nationality">Nationality</Label>
								<Input
									id="stay-guest-nationality"
									value={form.nationality}
									onChange={(e) => setField("nationality", e.target.value)}
								/>
							</div>
							<div className="space-y-1.5 sm:col-span-2">
								<Label htmlFor="stay-guest-address">Address</Label>
								<Input
									id="stay-guest-address"
									value={form.address}
									onChange={(e) => setField("address", e.target.value)}
								/>
							</div>
						</div>

						<div className="border-t pt-4">
							<p className="mb-3 text-sm font-semibold">Stay Details</p>
							<div className="grid gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<Label htmlFor="stay-guest-room">Room Number</Label>
									<Input
										id="stay-guest-room"
										required
										maxLength={10}
										value={form.roomNumber}
										onChange={(e) => setField("roomNumber", e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="stay-guest-checkout">Expected Check Out</Label>
									<Input
										id="stay-guest-checkout"
										type="date"
										value={form.expectedCheckOutDate}
										onChange={(e) => setField("expectedCheckOutDate", e.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="stay-guest-ref">Reservation Reference</Label>
									<Input
										id="stay-guest-ref"
										value={form.externalReservationRef}
										onChange={(e) => setField("externalReservationRef", e.target.value)}
									/>
								</div>
								<div className="space-y-1.5 sm:col-span-2">
									<Label htmlFor="stay-guest-notes">Notes</Label>
									<Input id="stay-guest-notes" value={form.notes} onChange={(e) => setField("notes", e.target.value)} />
								</div>
							</div>
						</div>

						<DialogFooter>
							<Button type="button" variant="outline" onClick={onClose}>
								Cancel
							</Button>
							<Button type="submit" variant="orange" disabled={submitting || !form.fullName.trim()}>
								{submitting ? "Saving…" : "Save Changes"}
							</Button>
						</DialogFooter>
					</form>
				)}
			</DialogContent>
		</Dialog>
	);
}
