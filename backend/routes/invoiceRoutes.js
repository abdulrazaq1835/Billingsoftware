import express from "express";
import {
  createInvoice,
  getInvoices,
  getInvoiceById,
  updateInvoice,
  deleteInvoice,
  downloadInvoicePDF,
  previewInvoice,
  quickInvoice,
  previewCustomInvoice,
  createCustomInvoice
} from "../controllers/invoiceController.js";

const router = express.Router();

// Fixed paths must come BEFORE "/:id"
router.post("/preview", previewInvoice);
router.post("/quick", quickInvoice);
router.post("/custom-preview", previewCustomInvoice);
router.post("/custom", createCustomInvoice);

router.route("/").post(createInvoice).get(getInvoices);
router.get("/:id/pdf", downloadInvoicePDF);
router.route("/:id").get(getInvoiceById).put(updateInvoice).delete(deleteInvoice);

export default router;