import { asyncHandler } from "../utils/asyncHandler";
import { archiveOldOrders } from "../services/archive.service";

export const archiveOldOrdersController = asyncHandler(async (_req, res) => {
  const result = await archiveOldOrders(30);
  res.status(200).json({
    success: true,
    data: result,
  });
});

