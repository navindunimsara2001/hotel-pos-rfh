export enum Category {
  DINING = "DINING",
  TOUR = "TOUR",
  MASSAGE = "MASSAGE",
}

export enum CustomerType {
  WALK_IN = "WALK_IN",
  RESIDENT = "RESIDENT",
}

export enum StayStatus {
  CHECKED_IN = "CHECKED_IN",
  CHECKED_OUT = "CHECKED_OUT",
  CANCELLED = "CANCELLED",
}

export enum OrderStatus {
  PENDING = "PENDING",
  CONFIRMED = "CONFIRMED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export enum OrderItemStatus {
  ORDERED = "ORDERED",
  PREPARING = "PREPARING",
  SERVED = "SERVED",
  CANCELLED = "CANCELLED",
}

export enum BillingMode {
  PAY_NOW = "PAY_NOW",
  CHARGE_TO_ROOM = "CHARGE_TO_ROOM",
}

export enum BillType {
  SERVICE = "SERVICE",
  STAY = "STAY",
}

export enum BillStatus {
  OPEN = "OPEN",
  PARTIALLY_PAID = "PARTIALLY_PAID",
  PAID = "PAID",
  VOID = "VOID",
}

export enum LineType {
  ROOM = "ROOM",
  SERVICE = "SERVICE",
}

export enum PaymentType {
  ADVANCE = "ADVANCE",
  BILL_PAYMENT = "BILL_PAYMENT",
  REFUND = "REFUND",
}

export enum PaymentMethod {
  CASH = "CASH",
  CARD = "CARD",
  BANK_TRANSFER = "BANK_TRANSFER",
  ONLINE = "ONLINE",
  OTHER = "OTHER",
}

export enum DishType {
  STARTER = "STARTER",
  MAIN = "MAIN",
  DESSERT = "DESSERT",
  BEVERAGE = "BEVERAGE",
  SNACK = "SNACK",
}

export const enumValues = <T extends Record<string, string>>(e: T): string[] =>
  Object.values(e);
