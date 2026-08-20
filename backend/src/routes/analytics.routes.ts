import { Router } from "express";
import {
  getOrdersPerDayController,
  getRevenuePerStoreController,
  getTopItemsController,
} from "../controllers/analytics.controller";

const router = Router();

router.get("/orders-per-day", getOrdersPerDayController);
router.get("/revenue-per-store", getRevenuePerStoreController);
router.get("/top-items", getTopItemsController);

export default router;

