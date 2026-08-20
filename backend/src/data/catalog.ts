export type StoreCatalog = {
  id: string;
  name: string;
};

export type ProductCatalog = {
  id: string;
  name: string;
  price: number;
};

export const STORES: StoreCatalog[] = [
  { id: "store1", name: "Downtown Store" },
  { id: "store2", name: "Airport Store" },
  { id: "store3", name: "Mall Store" },
];

export const PRODUCTS: ProductCatalog[] = [
  { id: "P001", name: "Classic Burger", price: 249 },
  { id: "P002", name: "Chicken Burger", price: 299 },
  { id: "P003", name: "French Fries", price: 149 },
  { id: "P004", name: "Veg Pizza", price: 399 },
  { id: "P005", name: "Chicken Pizza", price: 499 },
  { id: "P006", name: "Coke", price: 79 },
  { id: "P007", name: "Cold Coffee", price: 129 },
  { id: "P008", name: "Chocolate Shake", price: 179 },
];

const productMap = new Map(PRODUCTS.map((p) => [p.id, p]));

export function getProduct(productId: string): ProductCatalog | undefined {
  return productMap.get(productId);
}

export function getStore(storeId: string): StoreCatalog | undefined {
  return STORES.find((s) => s.id === storeId);
}

export type OrderLineSnapshot = {
  item_id: string;
  name: string;
  unit_price: number;
  qty: number;
  line_total: number;
};

/** Snapshot catalog name/price onto the line so historical orders stay accurate. */
export function snapshotOrderItems(
  items: Array<{ item_id: string; qty: number }>
): OrderLineSnapshot[] {
  return items.map((item) => {
    const product = getProduct(item.item_id);
    if (!product) {
      throw new Error(`Unknown product: ${item.item_id}`);
    }
    return {
      item_id: product.id,
      name: product.name,
      unit_price: product.price,
      qty: item.qty,
      line_total: product.price * item.qty,
    };
  });
}

export function sumLineTotals(items: Array<{ line_total: number }>): number {
  return items.reduce((sum, item) => sum + item.line_total, 0);
}
