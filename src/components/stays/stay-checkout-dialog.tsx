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
import { FormMessage } from "@components/ui/form";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { type CheckoutBillRequest, checkoutBillDto } from "@dto/bill.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2 } from "lucide-react";
import * as React from "react";
import type { Resolver } from "react-hook-form";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

type CheckoutDialogProps = {
	onComplete: () => void;
};

export function StayCheckoutDialog({ onComplete }: CheckoutDialogProps) {
	const [open, setOpen] = React.useState(false);
	const [stayId, setStayId] = React.useState<string | null>(null);
	const [submitting, setSubmitting] = React.useState(false);

	const form = useForm<CheckoutBillRequest>({
		resolver: zodResolver(checkoutBillDto) as unknown as Resolver<CheckoutBillRequest, unknown, CheckoutBillRequest>,
		defaultValues: {
			serviceChargePercent: 0,
			taxPercent: 0,
		},
	});

	const checkoutStay = useMutation({
		key: "stay",
		mutate: actions.checkoutStay,
		onSuccess: () => {
			toast.success("Stay checked out successfully");
			setOpen(false);
			setStayId(null);
			onComplete();
		},
		onError: () => {
			toast.error("Checkout failed");
			setSubmitting(false);
		},
	});

	React.useEffect(() => {
		const handler = (event: Event) => {
			const customEvent = event as CustomEvent<string>;
			setStayId(customEvent.detail);
			setOpen(true);
		};
		window.addEventListener("open-checkout-dialog", handler);
		return () => window.removeEventListener("open-checkout-dialog", handler);
	}, []);

	const handleSubmit = async (values: CheckoutBillRequest) => {
		if (!stayId) return;

		setSubmitting(true);
		await checkoutStay({
			stayId,
			serviceChargePercent: values.serviceChargePercent,
			taxPercent: values.taxPercent,
		});
		setSubmitting(false);
	};

	if (!stayId) return null;

	return (
		<Dialog
			open={open}
			onOpenChange={(v) => {
				if (!v) setStayId(null);
				setOpen(v);
			}}
		>
			<DialogContent className="max-w-md p-0">
				<DialogHeader>
					<DialogTitle>Checkout Stay</DialogTitle>
					<DialogDescription>
						Finalize the bill for this stay, including room charge and all unbilled service orders charged to the room.
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 p-6">
					<div className="space-y-2">
						<Label>Service Charge (%)</Label>
						<Input
							{...form.register("serviceChargePercent")}
							type="number"
							min="0"
							max="100"
							step="0.01"
							placeholder="0"
						/>
						{form.formState.errors.serviceChargePercent && (
							<FormMessage>{form.formState.errors.serviceChargePercent.message}</FormMessage>
						)}
					</div>

					<div className="space-y-2">
						<Label>Tax (%)</Label>
						<Input {...form.register("taxPercent")} type="number" min="0" max="100" step="0.01" placeholder="0" />
						{form.formState.errors.taxPercent && <FormMessage>{form.formState.errors.taxPercent.message}</FormMessage>}
					</div>

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => {
								setOpen(false);
								setStayId(null);
							}}
							disabled={submitting}
						>
							Cancel
						</Button>
						<Button type="submit" disabled={submitting}>
							{submitting ? (
								<>
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
									Checking out...
								</>
							) : (
								<>
									<CheckCircle2 className="mr-2 h-4 w-4" />
									Checkout
								</>
							)}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
