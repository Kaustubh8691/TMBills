import { Router } from "express";
import { validateZod } from "../middleware/zodValidation.middleware";
import {
  CreateOrderRequest,
  GetOrderStatsQuery,
  GetOrdersQuery,
  UpdateOrderStatusRequest,
} from "../validators/order.validator";
import {
  createOrderController,
  getOrderByIdController,
  getOrderStatsController,
  getOrdersController,
  updateOrderStatusController,
} from "../controllers/order.controller";

const router = Router();

router.post(
  "/",
  validateZod(CreateOrderRequest, "body"),
  createOrderController
);

router.get(
  "/stats",
  validateZod(GetOrderStatsQuery, "query"),
  getOrderStatsController
);

router.get("/", validateZod(GetOrdersQuery, "query"), getOrdersController);

router.get("/:id", getOrderByIdController);

router.patch(
  "/:id/status",
  validateZod(UpdateOrderStatusRequest, "body"),
  updateOrderStatusController
);

export default router;
