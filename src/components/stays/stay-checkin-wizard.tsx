import { Wizard } from "@components/custom/wizard";
import { CheckinCustomerStep } from "./steps/checkin-customer-step";
import { CheckinRoomStep } from "./steps/checkin-room-step";
import { CheckinSummaryStep } from "./steps/checkin-summary-step";

export function StayCheckinWizard() {
	return (
		<div className="mx-auto max-w-2xl space-y-6 p-8 pt-6 ring-1 ring-foreground/10">
			<Wizard.Root>
				<CheckinCustomerStep />
				<CheckinRoomStep />
				<CheckinSummaryStep />
			</Wizard.Root>
		</div>
	);
}
