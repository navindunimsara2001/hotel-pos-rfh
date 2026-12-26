import { Wizard } from "@components/custom/wizard";
import { CheckoutCompleteStep } from "./steps/checkout-complete-step";
import { CheckoutSearchStep } from "./steps/checkout-search-step";
import { CheckoutBillStep } from "./steps/checkout-bill-step";

export function StayCheckoutWizard() {
	return (
		<div className="mx-auto min-h-[60%] max-w-2xl p-8 pt-6 ring-1 ring-foreground/10">
			<Wizard.Root>
				<CheckoutSearchStep />
				<CheckoutBillStep />
				<CheckoutCompleteStep />
			</Wizard.Root>
		</div>
	);
}
