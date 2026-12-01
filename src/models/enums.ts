const freeze =<T> (arr: T) => Object.freeze(arr);

export const CATEGORY = freeze(['DINING', 'TOUR', 'MASSAGE']);
export const CUSTOMER_TYPE = freeze(['WALK_IN', 'RESIDENT']);
export const STAY_STATUS = freeze(['CHECKED_IN', 'CHECKED_OUT', 'CANCELLED']);
export const ORDER_STATUS = freeze(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']);
export const ORDER_ITEM_STATUS = freeze(['ORDERED', 'PREPARING', 'SERVED', 'CANCELLED']);
export const BILLING_MODE = freeze(['PAY_NOW', 'CHARGE_TO_ROOM']);
export const BILL_TYPE = freeze(['SERVICE', 'STAY']);
export const BILL_STATUS = freeze(['OPEN', 'PARTIALLY_PAID', 'PAID', 'VOID']);
export const LINE_TYPE = freeze(['ROOM', 'SERVICE']);
export const PAYMENT_TYPE = freeze(['ADVANCE', 'BILL_PAYMENT', 'REFUND']);
export const PAYMENT_METHOD = freeze(['CASH', 'CARD', 'BANK_TRANSFER', 'ONLINE', 'OTHER']);
export const DISH_TYPE = freeze(['STARTER', 'MAIN', 'DESSERT', 'BEVERAGE', 'SNACK']);
