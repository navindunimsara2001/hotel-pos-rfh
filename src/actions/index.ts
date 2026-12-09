import billActions from "@actions/bills";
import catalogItemActions from "@actions/catalog-items";
import checkoutActions from "@actions/checkout";
import customerActions from "@actions/customers";
import service_order from "@actions/service-orders";
import serviceOrderActions from "@actions/service-orders";
import stayActions from "@actions/stays";

export const server = {
	...customerActions,
	...catalogItemActions,
	...stayActions,
	...serviceOrderActions,
	...billActions,
	...checkoutActions,
	...service_order,
};
