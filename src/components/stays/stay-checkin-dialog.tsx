import { actions } from "astro:actions";
import { useMutation } from "@components/hooks/use-query";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@components/ui/dialog";
import { CustomerDto, type CustomerRequest } from "@dto/customer.dto";
import { type StayRoomEntry, stayRoomEntryDto } from "@dto/stay.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import type { CustomerDocument } from "@types";
import { CustomerType } from "@types";
import { ArrowRight } from "lucide-react";
import * as React from "react";
import type { Resolver } from "react-hook-form";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CustomerCreateStep } from "./steps/customer-create";
import { CustomerDetailsStep } from "./steps/customer-details";
import { CustomerSearchStep } from "./steps/customer-search";
import { RoomEntryStep } from "./steps/room-entry";

type Step = 1 | 2 | 3;

export function StayCheckinDialog() {
	const [open, setOpen] = React.useState(false);
	const [step, setStep] = React.useState<Step>(1);
	const [mode, setMode] = React.useState<"select" | "create">("select");
	const [customer, setCustomer] = React.useState<CustomerDocument | null>(null);
	const [results, setResults] = React.useState<CustomerDocument[]>([]);
	const [query, setQuery] = React.useState("");
	const [submitting, setSubmitting] = React.useState(false);

	const createForm = useForm<CustomerRequest>({
		resolver: zodResolver(CustomerDto),
		defaultValues: {
			fullName: "",
			phone: "",
			email: "",
			nicPassport: "",
			nationality: "",
			address: "",
			customerType: CustomerType.WALK_IN,
		},
	});

	const stayForm = useForm<StayRoomEntry>({
		resolver: zodResolver(stayRoomEntryDto) as unknown as Resolver<StayRoomEntry, unknown, StayRoomEntry>,
		defaultValues: {
			roomNumber: "",
			roomChargeTotal: 0,
			expectedCheckOutDate: undefined,
			externalReservationRef: "",
			notes: "",
		},
	});

	const createStay = useMutation({
		key: "stay",
		mutate: actions.createStay,
		onSuccess: () => {
			toast.success("Guest checked in successfully");
			resetWizard();
			setOpen(false);
		},
		onError: () => {
			toast.error("Check-in failed");
			setSubmitting(false);
		},
	});

	const resetWizard = React.useCallback(() => {
		setStep(1);
		setMode("select");
		setCustomer(null);
		setResults([]);
		setQuery("");
		setSubmitting(false);
		createForm.reset({
			fullName: "",
			phone: "",
			email: "",
			nicPassport: "",
			nationality: "",
			address: "",
			customerType: CustomerType.WALK_IN,
		});
		stayForm.reset({
			roomNumber: "",
			roomChargeTotal: 0,
			expectedCheckOutDate: undefined,
			externalReservationRef: "",
			notes: "",
		});
	}, [createForm, stayForm]);

	React.useEffect(() => {
		const handler = () => {
			resetWizard();
			setOpen(true);
		};
		window.addEventListener("open-checkin-dialog", handler);
		return () => window.removeEventListener("open-checkin-dialog", handler);
	}, [resetWizard]);

	const pickCustomer = (c: CustomerDocument) => {
		setCustomer(c);
		setMode("select");
		setStep(2);
	};

	const createNew = () => {
		setCustomer(null);
		setMode("create");
		setStep(2);
	};

	const handleCreateCustomer = async (values: CustomerRequest) => {
		const result = await actions.createCustomer(values);
		if (result.error) {
			toast.error(result.error.message ?? "Failed to create customer");
			return;
		}
		toast.success("Customer created");
		setCustomer(result.data);
		setStep(3);
	};

	const handleCheckIn = async (values: StayRoomEntry) => {
		if (!customer) return;

		setSubmitting(true);
		await createStay({
			customerId: customer._id.toString(),
			...values,
		});
		setSubmitting(false);
	};

	const goBack = () => setStep((s) => (s <= 1 ? 1 : ((s - 1) as Step)));

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogContent className="max-w-2xl p-0 sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle>Check In Guest</DialogTitle>
					<DialogDescription>3-step check-in: find or create a customer, then assign a room.</DialogDescription>
				</DialogHeader>

				<div className="flex items-center gap-2 px-6 pb-4 text-sm">
					{[1, 2, 3].map((n) => (
						<React.Fragment key={n}>
							<div
								className={[
									"flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-medium",
									step >= n
										? "bg-primary text-primary-foreground border-primary"
										: "border-input text-muted-foreground",
								].join(" ")}
							>
								{n}
							</div>
							{n < 3 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
						</React.Fragment>
					))}
				</div>

				<div className="p-6">
					{step === 1 && (
						<CustomerSearchStep
							query={query}
							setQuery={setQuery}
							results={results}
							setResults={setResults}
							onCreateNew={createNew}
							onPickCustomer={pickCustomer}
						/>
					)}
					{step === 2 && mode === "select" && customer && (
						<CustomerDetailsStep customer={customer} onBack={goBack} onEnterRoom={() => setStep(3)} />
					)}
					{step === 2 && mode === "create" && (
						<CustomerCreateStep form={createForm} onSubmit={handleCreateCustomer} onBack={goBack} />
					)}
					{step === 3 && customer && (
						<RoomEntryStep form={stayForm} onSubmit={handleCheckIn} onBack={goBack} submitting={submitting} />
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
