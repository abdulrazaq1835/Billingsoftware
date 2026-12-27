import express from "express";
import { createCompany, getCompany, updateCompany } from "../controllers/companyController.js";

const router = express.Router();

router.route("/").post(createCompany).get(getCompany).put(updateCompany);

export default router;