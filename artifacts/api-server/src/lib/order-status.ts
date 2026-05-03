// Linear status machine for orders. Cancellation allowed from any non-terminal state.
// Used by Day 1 (DELETE guard, lock check) and Day 2 (transition validation, stepper UI).

export const ORDER_STATUSES = [
  "confirmed",
  "preparing",
  "packed",
  "out_for_delivery",
  "delivered",
  "invoiced",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STEPPER: ReadonlyArray<OrderStatus> = [
  "confirmed",
  "preparing",
  "packed",
  "out_for_delivery",
  "delivered",
  "invoiced",
];

const NEXT: Record<OrderStatus, ReadonlyArray<OrderStatus>> = {
  confirmed: ["preparing", "cancelled"],
  preparing: ["packed", "cancelled"],
  packed: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: ["invoiced"],
  invoiced: [],
  cancelled: [],
};

export const UNDELETABLE_STATUSES: ReadonlyArray<OrderStatus> = [
  "out_for_delivery",
  "delivered",
  "invoiced",
];

export const TERMINAL_STATUSES: ReadonlyArray<OrderStatus> = ["invoiced", "cancelled"];

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;
  return NEXT[from].includes(to);
}

export function allowedNext(from: OrderStatus): ReadonlyArray<OrderStatus> {
  return NEXT[from];
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as ReadonlyArray<string>).includes(value);
}

export function isUndeletable(status: string): boolean {
  return (UNDELETABLE_STATUSES as ReadonlyArray<string>).includes(status);
}
