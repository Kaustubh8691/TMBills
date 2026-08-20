import { OrderStatus } from "../models/order.model";

/**
 * Allowed next statuses for each current status.
 * Extend here (CANCELLED, READY, …) rather than scattering ifs.
 */
export const STATUS_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PLACED: ["PREPARING"],
  PREPARING: ["COMPLETED"],
  COMPLETED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return STATUS_TRANSITIONS[from].includes(to);
}

/** The only status that is allowed to move to `to`. */
export function requiredCurrentStatus(to: OrderStatus): OrderStatus | null {
  const from = (Object.keys(STATUS_TRANSITIONS) as OrderStatus[]).find((status) =>
    STATUS_TRANSITIONS[status].includes(to)
  );
  return from ?? null;
}
