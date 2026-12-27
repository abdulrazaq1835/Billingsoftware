
import express from "express";

import {
  createClient,
  getClients,
  getClientById,
  updateClient,
  deleteClient
} from "../controllers/clientController.js";

const router = express.Router();

// Create Client
router.post("/", createClient);

// Get All Clients
router.get("/", getClients);

// Get Single Client
router.get("/:id", getClientById);

// Update Client
router.put("/:id", updateClient);

// Delete / Deactivate Client
router.delete("/:id", deleteClient);

export default router;
