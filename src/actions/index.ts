import customerActions from "@actions/customers";
import catalogItemActions from "@actions/catalog-items";
import stayActions from "@actions/stays";
import serviceOrderActions from "@actions/service-orders";
import billActions from "@actions/bills";
import checkoutActions from "@actions/checkout";

 export const server = {
  ...customerActions,
  ...catalogItemActions,
  ...stayActions,
  ...serviceOrderActions,
  ...billActions,
  ...checkoutActions,
}
