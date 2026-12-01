import { Bill } from './Bill';
import { CatalogItem } from './CatalogItem';
import { Counter } from './Counter';
import { Customer } from './Customer';
import { ServiceOrder } from './ServiceOrder';
import { Setting } from './Setting';
import { Stay } from './Stay';

export {Customer} from './Customer';
export { Stay } from './Stay';
export { CatalogItem, Dish, Tour, Massage } from './CatalogItem';
export {ServiceOrder} from './ServiceOrder';
export {Bill} from './Bill';
export { Counter, nextNumber } from './Counter';
export {Setting} from './Setting';
export * from './enums';

// Models that own a collection (Dish / Tour / Massage share CatalogItem's collection)
export const registry = { Customer, Stay, CatalogItem, ServiceOrder, Bill, Counter, Setting };
