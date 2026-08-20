import { Schema, model } from "mongoose";
import type { Types } from "mongoose";

export type OrderStatus = "PLACED" | "PREPARING" | "COMPLETED";

export type OrderItem = {
  item_id: string;
  name: string;
  unit_price: number;
  qty: number;
  line_total: number;
};

export type Order = {
  _id: Types.ObjectId;
  store_id: string;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  idempotency_key?: string;
  created_at: Date;
  updated_at: Date;
};

const orderItemSchema = new Schema<OrderItem>(
  {
    item_id: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    unit_price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
    line_total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new Schema<Order>(
  {
    store_id: { type: String, required: true, trim: true },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: [(v: OrderItem[]) => v.length > 0, "items required"],
    },
    total_amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      required: true,
      enum: ["PLACED", "PREPARING", "COMPLETED"],
      default: "PLACED",
    },
    idempotency_key: { type: String, trim: true },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    versionKey: false,
  }
);

// Required indexes (assignment):
orderSchema.index({ store_id: 1 });
orderSchema.index({ created_at: 1 });

// Compound index for the real query pattern:
// WHERE store_id = ? ORDER BY created_at DESC (with skip/limit pagination)
orderSchema.index({ store_id: 1, created_at: -1 });

// Sparse unique index: only orders created with Idempotency-Key are indexed.
orderSchema.index({ idempotency_key: 1 }, { unique: true, sparse: true });

export const OrderModel = model<Order>("Order", orderSchema);

