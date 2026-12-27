import { Bill } from "./bill.entity";
import { CatalogItem } from "./catalog-item.entity";
import { Counter } from "./counter.entity";
import { Customer } from "./customer.entity";
import { ServiceOrder } from "./service-order.entity";
import { Setting } from "./setting.entity";
import { Staff } from "./staff.entity";
import { Stay } from "./stay.entity";

export type { BillLine, BillPayment } from "./bill.entity";
export { Bill } from "./bill.entity";
export { CatalogItem } from "./catalog-item.entity";
export { Counter } from "./counter.entity";
export { Customer } from "./customer.entity";
export type { OrderItem } from "./service-order.entity";
export { ServiceOrder } from "./service-order.entity";
export { Setting } from "./setting.entity";
export { Staff } from "./staff.entity";
export { Stay } from "./stay.entity";

export const ENTITIES = [Customer, CatalogItem, Bill, Counter, ServiceOrder, Setting, Staff, Stay];
