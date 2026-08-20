import { Router } from "express";
import { archiveOldOrdersController } from "../controllers/archive.controller";

const router = Router();

router.post("/", archiveOldOrdersController);

export default router;

