import express from "express";
import rateLimit from "express-rate-limit";
import { setupAdmin, login, logout, getMe } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Brute force se bachne ke liye: 15 min mein 10 attempts
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Too many attempts, try again later" }
});

router.post("/setup", loginLimiter, setupAdmin);
router.post("/login", loginLimiter, login);
router.post("/logout", logout);
router.get("/me", protect, getMe);

export default router;