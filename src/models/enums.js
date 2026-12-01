'use strict';

const freeze = (arr) => Object.freeze(arr);

module.exports = {
  CATEGORY: freeze(['DINING', 'TOUR', 'MASSAGE']),
  CUSTOMER_TYPE: freeze(['WALK_IN', 'RESIDENT']),
  STAY_STATUS: freeze(['CHECKED_IN', 'CHECKED_OUT', 'CANCELLED']),
  ORDER_STATUS: freeze(['PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
  ORDER_ITEM_STATUS: freeze(['ORDERED', 'PREPARING', 'SERVED', 'CANCELLED']),
  BILLING_MODE: freeze(['PAY_NOW', 'CHARGE_TO_ROOM']),
  BILL_TYPE: freeze(['SERVICE', 'STAY']),
  BILL_STATUS: freeze(['OPEN', 'PARTIALLY_PAID', 'PAID', 'VOID']),
  LINE_TYPE: freeze(['ROOM', 'SERVICE']),
  PAYMENT_TYPE: freeze(['ADVANCE', 'BILL_PAYMENT', 'REFUND']),
  PAYMENT_METHOD: freeze(['CASH', 'CARD', 'BANK_TRANSFER', 'ONLINE', 'OTHER']),
  DISH_TYPE: freeze(['STARTER', 'MAIN', 'DESSERT', 'BEVERAGE', 'SNACK']),
};
