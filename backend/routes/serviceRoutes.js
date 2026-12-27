import express from "express";
import {
  createServiceRecord,
  getServiceRecords,
  getServiceRecordById,
  updateServiceRecord,
  deleteServiceRecord
} from "../controllers/serviceController.js";

const router = express.Router();

router.route("/").post(createServiceRecord).get(getServiceRecords);
router.route("/:id").get(getServiceRecordById).put(updateServiceRecord).delete(deleteServiceRecord);

export default router;