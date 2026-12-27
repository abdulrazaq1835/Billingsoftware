import express from "express";
import {
  createTemplate,
  getTemplates,
  getTemplateById,
  updateTemplate,
  deactivateTemplate
} from "../controllers/templateController.js";

const router = express.Router();

router.route("/").post(createTemplate).get(getTemplates);
router.route("/:id").get(getTemplateById).put(updateTemplate).delete(deactivateTemplate);

export default router;