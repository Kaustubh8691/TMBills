import { asyncHandler } from "../utils/asyncHandler";
import { PRODUCTS, STORES } from "../data/catalog";

export const getStoresController = asyncHandler(async (_req, res) => {
  res.status(200).json({ success: true, data: STORES });
});

export const getProductsController = asyncHandler(async (_req, res) => {
  res.status(200).json({ success: true, data: PRODUCTS });
});
