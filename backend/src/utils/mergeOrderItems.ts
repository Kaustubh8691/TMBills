export type OrderLineItem = {
  item_id: string;
  qty: number;
};

/**
 * Collapse duplicate item_ids into a single line, summing quantities.
 * First-seen item_id order is preserved.
 */
export function mergeDuplicateItems(items: OrderLineItem[]): OrderLineItem[] {
  const merged = new Map<string, number>();
  const order: string[] = [];

  for (const item of items) {
    if (!merged.has(item.item_id)) {
      order.push(item.item_id);
    }
    merged.set(item.item_id, (merged.get(item.item_id) ?? 0) + item.qty);
  }

  return order.map((item_id) => ({
    item_id,
    qty: merged.get(item_id) as number,
  }));
}
