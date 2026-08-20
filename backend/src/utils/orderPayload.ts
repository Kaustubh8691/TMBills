import { OrderItem } from "../models/order.model";
import { CreateOrderRequestType } from "../validators/order.validator";
import { mergeDuplicateItems } from "./mergeOrderItems";

function sortItemKeys(
  items: Array<{ item_id: string; qty: number }>
): Array<{ item_id: string; qty: number }> {
  return mergeDuplicateItems(items).sort((a, b) =>
    a.item_id.localeCompare(b.item_id)
  );
}

/** Same store + same merged item_id/qty. Client total_amount is ignored. */
export function orderPayloadMatches(
  order: {
    store_id: string;
    items: OrderItem[];
  },
  data: CreateOrderRequestType
): boolean {
  if (order.store_id !== data.store_id) {
    return false;
  }

  const existingItems = sortItemKeys(order.items);
  const requestItems = sortItemKeys(data.items);

  return JSON.stringify(existingItems) === JSON.stringify(requestItems);
}
