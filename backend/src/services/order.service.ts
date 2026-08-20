import mongoose from "mongoose";
import { OrderModel, OrderStatus, OrderItem } from "../models/order.model";
import {
  CreateOrderRequestType,
  GetOrdersQueryType,
  UpdateOrderStatusRequestType,
} from "../validators/order.validator";
import { AppError } from "../utils/AppError";
import { isDuplicateKeyError } from "../utils/mongoErrors";
import { orderPayloadMatches } from "../utils/orderPayload";
import { emitOrderCreated, emitOrderStatusUpdated } from "../socket/socket";
import {
  getProduct,
  getStore,
  snapshotOrderItems,
  sumLineTotals,
} from "../data/catalog";
import { mergeDuplicateItems } from "../utils/mergeOrderItems";
import { requiredCurrentStatus } from "../domain/orderStatus";
import { logger } from "../utils/logger";

export type OrderResponse = {
  id: string;
  store_id: string;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  created_at: Date;
  updated_at: Date;
};

type OrderDocumentShape = {
  _id: mongoose.Types.ObjectId;
  store_id: string;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  created_at: Date;
  updated_at: Date;
};

function toOrderResponse(order: OrderDocumentShape): OrderResponse {
  return {
    id: order._id.toString(),
    store_id: order.store_id,
    items: order.items,
    total_amount: order.total_amount,
    status: order.status,
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}

function buildPricedOrder(data: CreateOrderRequestType): {
  items: OrderItem[];
  total_amount: number;
} {
  if (!getStore(data.store_id)) {
    throw new AppError(`Unknown store: ${data.store_id}`, 400, "INVALID_STORE");
  }

  const merged = mergeDuplicateItems(data.items);

  for (const item of merged) {
    if (!getProduct(item.item_id)) {
      throw new AppError(
        `Unknown product: ${item.item_id}`,
        400,
        "INVALID_PRODUCT"
      );
    }
  }

  const items = snapshotOrderItems(merged);
  const total_amount = sumLineTotals(items);

  if (
    data.total_amount !== undefined &&
    data.total_amount !== total_amount
  ) {
    logger.warn("client_total_ignored", {
      clientTotal: data.total_amount,
      catalogTotal: total_amount,
      storeId: data.store_id,
    });
  }

  return { items, total_amount };
}

function buildOrderFilter(params: {
  store_id?: string;
  status?: OrderStatus;
  search?: string;
}): Record<string, unknown> {
  const filter: Record<string, unknown> = {};

  if (params.store_id) {
    filter.store_id = params.store_id;
  }

  if (params.status) {
    filter.status = params.status;
  }

  const search = params.search?.trim();
  if (search) {
    filter.$expr = {
      $regexMatch: {
        input: { $toString: "$_id" },
        regex: search,
        options: "i",
      },
    };
  }

  return filter;
}

async function findOrderByIdempotencyKey(
  idempotencyKey: string
): Promise<OrderDocumentShape | null> {
  const existing = await OrderModel.findOne({ idempotency_key: idempotencyKey })
    .lean()
    .exec();

  if (!existing) {
    return null;
  }

  return existing as unknown as OrderDocumentShape;
}

export type CreateOrderResult = {
  order: OrderResponse;
  isReplay: boolean;
};

export async function createOrder(
  data: CreateOrderRequestType,
  idempotencyKey?: string
): Promise<CreateOrderResult> {
  const priced = buildPricedOrder(data);

  if (idempotencyKey) {
    const existing = await findOrderByIdempotencyKey(idempotencyKey);
    if (existing) {
      if (!orderPayloadMatches(existing, data)) {
        throw new AppError(
          "Idempotency key reused with different request body",
          409,
          "IDEMPOTENCY_KEY_CONFLICT"
        );
      }

      return { order: toOrderResponse(existing), isReplay: true };
    }
  }

  try {
    const created = await OrderModel.create({
      store_id: data.store_id,
      items: priced.items,
      total_amount: priced.total_amount,
      status: "PLACED",
      ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}),
    });

    const order = toOrderResponse(created);
    emitOrderCreated(order);
    return { order, isReplay: false };
  } catch (err) {
    if (idempotencyKey && isDuplicateKeyError(err)) {
      const existing = await findOrderByIdempotencyKey(idempotencyKey);
      if (existing && orderPayloadMatches(existing, data)) {
        return { order: toOrderResponse(existing), isReplay: true };
      }

      throw new AppError(
        "Idempotency key reused with different request body",
        409,
        "IDEMPOTENCY_KEY_CONFLICT"
      );
    }

    throw err;
  }
}

export async function getOrderById(orderId: string): Promise<OrderResponse> {
  assertValidObjectId(orderId);

  const order = await OrderModel.findById(orderId).lean().exec();
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  return toOrderResponse(order as unknown as OrderDocumentShape);
}

export async function getOrdersByStore(
  params: GetOrdersQueryType
): Promise<{
  orders: OrderResponse[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  const { store_id, status, search, page, limit } = params;
  const skip = (page - 1) * limit;
  const filter = buildOrderFilter({ store_id, status, search });

  const [total, orders] = await Promise.all([
    OrderModel.countDocuments(filter),
    OrderModel.find(filter)
      .sort({ created_at: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
      .exec(),
  ]);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    orders: orders.map((o) =>
      toOrderResponse(o as unknown as OrderDocumentShape)
    ),
    pagination: {
      page,
      limit,
      total,
      totalPages,
    },
  };
}

export async function getOrderStats(storeId?: string): Promise<{
  total: number;
  placed: number;
  preparing: number;
  completed: number;
}> {
  const filter = storeId ? { store_id: storeId } : {};

  const [total, placed, preparing, completed] = await Promise.all([
    OrderModel.countDocuments(filter),
    OrderModel.countDocuments({ ...filter, status: "PLACED" }),
    OrderModel.countDocuments({ ...filter, status: "PREPARING" }),
    OrderModel.countDocuments({ ...filter, status: "COMPLETED" }),
  ]);

  return { total, placed, preparing, completed };
}

function assertValidObjectId(id: string): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError("Invalid order id", 400, "INVALID_OBJECT_ID");
  }
}

export async function updateOrderStatus(
  orderId: string,
  data: UpdateOrderStatusRequestType
): Promise<OrderResponse> {
  assertValidObjectId(orderId);

  const nextStatus = data.status;
  const expectedCurrent = requiredCurrentStatus(nextStatus);

  if (!expectedCurrent) {
    const exists = await OrderModel.findById(orderId).lean().exec();
    if (!exists) {
      throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    }

    throw new AppError(
      "Invalid order status transition",
      400,
      "INVALID_STATUS_TRANSITION"
    );
  }

  const updated = await OrderModel.findOneAndUpdate(
    { _id: orderId, status: expectedCurrent },
    { $set: { status: nextStatus } },
    { new: true }
  ).exec();

  if (!updated) {
    const exists = await OrderModel.findById(orderId).lean().exec();
    if (!exists) {
      throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    }

    throw new AppError(
      "Invalid order status transition",
      400,
      "INVALID_STATUS_TRANSITION"
    );
  }

  const order = toOrderResponse(updated);
  emitOrderStatusUpdated(order);
  return order;
}
