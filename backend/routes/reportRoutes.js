import express from "express";
import {
  getPendingReport,
  getMonthlyReport,
  getClientStatement,
  getGstReport,
  getDashboard
} from "../controllers/reportController.js";

const router = express.Router();

router.get("/dashboard", getDashboard);
router.get("/pending", getPendingReport);
router.get("/monthly", getMonthlyReport);
router.get("/client/:id", getClientStatement);
router.get("/gst", getGstReport);

export default router;