import { Schema, model } from "mongoose";
import type { Types } from "mongoose";
import { OrderItem, OrderStatus } from "./order.model";

export type OrderArchive = {
  _id: Types.ObjectId;
  original_order_id: Types.ObjectId;
  store_id: string;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  created_at: Date;
  updated_at: Date;
  archived_at: Date;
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

const orderArchiveSchema = new Schema<OrderArchive>(
  {
    original_order_id: { type: Schema.Types.ObjectId, required: true },
    store_id: { type: String, required: true, trim: true },
    items: { type: [orderItemSchema], required: true },
    total_amount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      required: true,
      enum: ["PLACED", "PREPARING", "COMPLETED"],
    },
    created_at: { type: Date, required: true },
    updated_at: { type: Date, required: true },
    archived_at: { type: Date, required: true, default: () => new Date() },
  },
  { versionKey: false }
);

orderArchiveSchema.index({ original_order_id: 1 }, { unique: true });
orderArchiveSchema.index({ archived_at: 1 });
orderArchiveSchema.index({ store_id: 1, created_at: -1 });

export const OrderArchiveModel = model<OrderArchive>(
  "OrderArchive",
  orderArchiveSchema,
  "orders_archive"
);

