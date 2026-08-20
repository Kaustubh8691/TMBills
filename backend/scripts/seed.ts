import mongoose from "mongoose";
import dotenv from "dotenv";
import { connectDatabase } from "../src/config/database";
import { OrderModel } from "../src/models/order.model";
import { OrderArchiveModel } from "../src/models/orderArchive.model";
import {
  PRODUCTS,
  STORES,
  snapshotOrderItems,
  sumLineTotals,
} from "../src/data/catalog";

dotenv.config();

type SeedItem = { item_id: string; qty: number };

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function buildItems(): SeedItem[] {
  const count = Math.floor(Math.random() * 3) + 1;
  const chosen = new Set<string>();
  const items: SeedItem[] = [];

  while (items.length < count) {
    const product = pickRandom(PRODUCTS);
    if (chosen.has(product.id)) continue;
    chosen.add(product.id);
    items.push({ item_id: product.id, qty: Math.floor(Math.random() * 3) + 1 });
  }

  return items;
}

function daysAgo(days: number, hour = 12): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function seed(): Promise<void> {
  await connectDatabase();

  await OrderModel.deleteMany({});
  await OrderArchiveModel.deleteMany({});

  const statuses: Array<"PLACED" | "PREPARING" | "COMPLETED"> = [
    "PLACED",
    "PREPARING",
    "COMPLETED",
  ];

  const ordersToCreate = 22;

  for (let i = 0; i < ordersToCreate; i += 1) {
    const store = pickRandom(STORES);
    const items = snapshotOrderItems(buildItems());
    const total_amount = sumLineTotals(items);
    const status = statuses[i % statuses.length];
    const created_at = daysAgo(i % 7, 9 + (i % 8));

    const order = await OrderModel.create({
      store_id: store.id,
      items,
      total_amount,
      status,
    });

    await OrderModel.updateOne(
      { _id: order._id },
      { $set: { created_at, updated_at: created_at } }
    );
  }

  console.log(`[seed] Created ${ordersToCreate} demo orders across ${STORES.length} stores.`);
  console.log("[seed] Stores:", STORES.map((s) => `${s.id} (${s.name})`).join(", "));
  console.log("[seed] Products:", PRODUCTS.length);

  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error("[seed] Failed:", err);
  await mongoose.disconnect();
  process.exit(1);
});
