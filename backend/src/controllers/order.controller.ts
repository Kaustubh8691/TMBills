import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import {
  createOrder,
  getOrderById,
  getOrderStats,
  getOrdersByStore,
  updateOrderStatus,
} from "../services/order.service";
import {
  CreateOrderRequestType,
  GetOrderStatsQueryType,
  GetOrdersQueryType,
  UpdateOrderStatusRequestType,
} from "../validators/order.validator";

export const createOrderController = asyncHandler(async (req, res) => {
  const body = req.body as CreateOrderRequestType;
  const idempotencyKeyHeader = req.header("Idempotency-Key");
  const idempotencyKey = idempotencyKeyHeader?.trim() || undefined;

  const result = await createOrder(body, idempotencyKey);

  res.status(result.isReplay ? 200 : 201).json({
    success: true,
    data: result.order,
  });
});

export const getOrdersController = asyncHandler(async (req, res) => {
  const query = req.query as unknown as GetOrdersQueryType;
  const result = await getOrdersByStore(query);

  res.status(200).json({
    success: true,
    data: result.orders,
    pagination: result.pagination,
  });
});

export const getOrderStatsController = asyncHandler(async (req, res) => {
  const query = req.query as unknown as GetOrderStatsQueryType;
  const stats = await getOrderStats(query.store_id);
  res.status(200).json({ success: true, data: stats });
});

export const getOrderByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const order = await getOrderById(id);
    res.status(200).json({ success: true, data: order });
  }
);

export const updateOrderStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const body = req.body as UpdateOrderStatusRequestType;
    const updated = await updateOrderStatus(id, body);

    res.status(200).json({
      success: true,
      data: updated,
    });
  }
);
