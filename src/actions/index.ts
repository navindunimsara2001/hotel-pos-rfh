import billActions from "@actions/bills";
import catalogItemActions from "@actions/catalog-items";
import checkoutActions from "@actions/checkout";
import customerActions from "@actions/customers";
import reportActions from "@actions/reports";
import service_order from "@actions/service-orders";
import serviceOrderActions from "@actions/service-orders";
import settingsActions from "@actions/settings";
import staffActions from "@actions/staff";
import stayActions from "@actions/stays";

export const server = {
	...customerActions,
	...catalogItemActions,
	...stayActions,
	...serviceOrderActions,
	...billActions,
	...checkoutActions,
	...settingsActions,
	...staffActions,
	...service_order,
	...reportActions,
};
