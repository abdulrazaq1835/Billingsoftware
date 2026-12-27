import express from "express";
import { createPayment, getPayments, deletePayment } from "../controllers/paymentController.js";

const router = express.Router();

router.route("/").post(createPayment).get(getPayments);
router.route("/:id").delete(deletePayment);

export default router;