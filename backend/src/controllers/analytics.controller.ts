import { asyncHandler } from "../utils/asyncHandler";
import {
  getOrdersPerDay,
  getRevenuePerStore,
  getTopItems,
} from "../services/analytics.service";

export const getOrdersPerDayController = asyncHandler(async (_req, res) => {
  const data = await getOrdersPerDay();
  res.status(200).json({ success: true, data });
});

export const getRevenuePerStoreController = asyncHandler(async (_req, res) => {
  const data = await getRevenuePerStore();
  res.status(200).json({ success: true, data });
});

export const getTopItemsController = asyncHandler(async (_req, res) => {
  const data = await getTopItems();
  res.status(200).json({ success: true, data });
});

