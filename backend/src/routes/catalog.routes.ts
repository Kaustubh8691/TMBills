import { Router } from "express";
import {
  getProductsController,
  getStoresController,
} from "../controllers/catalog.controller";

const router = Router();

router.get("/stores", getStoresController);
router.get("/products", getProductsController);

export default router;
