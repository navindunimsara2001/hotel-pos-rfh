"use client";

import { actions } from "astro:actions";
import { UserSelector, type CustomerSelection } from "@components/custom/user-selector";
import { useWizard, Wizard } from "@components/custom/wizard";
import { Button } from "@components/ui/button";
import { CustomerDto, type CustomerRequest } from "@dto/customer.dto";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Customer } from "@types";
import { Plus } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CustomerCreateForm } from "./checkin-customer-create";

interface SelectedCustomer {
	id: string;
	fullName: string;
	phone: string;
}

const EMPTY_CUSTOMER: CustomerRequest = {
	fullName: "",
	phone: "",
	email: "",
	nicPassport: "",
	nationality: "",
	address: "",
};

export function CheckinCustomerStep() {
	const { reset } = useWizard();
	const [createMode, setCreateMode] = React.useState(false);
	const [selectorKey, setSelectorKey] = React.useState(0);
	const [customer, setCustomer] = React.useState<SelectedCustomer | null>(null);
	const [selectedCustomer, setSelectedCustomer] = React.useState<CustomerSelection | null>(null);

	const createForm = useForm<CustomerRequest>({
		resolver: zodResolver(CustomerDto),
		values: EMPTY_CUSTOMER,
	});

	const resetForm = React.useCallback(() => {
		createForm.reset(EMPTY_CUSTOMER);
	}, [createForm]);

	const clearCustomer = React.useCallback(() => {
		resetForm();
		setCreateMode(false);
		setSelectorKey((k) => k + 1);
		setCustomer(null);
		setSelectedCustomer(null);
		reset();
	}, [resetForm, reset]);

	const handleCustomerSelect = (value: CustomerSelection | null) => {
		if (!value?.customerId) {
			clearCustomer();
			setSelectedCustomer(null);
			return;
		}

		setSelectedCustomer(value);
		setCustomer({ id: value.customerId, fullName: value.guestName, phone: value.phone });
		setCreateMode(false);
		createForm.reset({
			fullName: value.guestName,
			phone: value.phone,
			email: "",
			nicPassport: "",
			nationality: "",
			address: "",
		});
	};

	const handleCreateCustomer = async (values: CustomerRequest) => {
		const result = await actions.createCustomer(values);
		if (result.error) {
			toast.error(result.error.message ?? "Failed to create customer");
			return;
		}
		const created = result.data as Customer;
		toast.success("Customer created");
		setCustomer({ id: created.id, fullName: created.fullName, phone: created.phone });
		setCreateMode(false);
	};

	const canNext = !!customer;

	const onNext = async () => {
		return customer;
	};

	return (
		<Wizard.Page
			id="customer"
			title="Guest"
			description="Select or create a guest to begin check-in."
			nextLabel="Next"
			canNext={canNext}
			onNext={onNext}
			isFirst
		>
			<div className="space-y-6">
				{/* Select or create a customer */}
				<div className="flex max-w-lg items-center gap-2">
					<UserSelector
						key={selectorKey}
						value={selectedCustomer}
						onChange={handleCustomerSelect}
						mode="checkin"
						className="shrink grow"
					/>
					<Button variant="outline" size="icon-lg" className="size-10" onClick={() => setCreateMode(true)}>
						<Plus className="size-4" />
					</Button>
				</div>
				<CustomerCreateForm
					form={createForm}
					onSubmit={handleCreateCustomer}
					readonly={!createMode}
					overlay={!createMode && !customer}
				/>
			</div>
		</Wizard.Page>
	);
}
