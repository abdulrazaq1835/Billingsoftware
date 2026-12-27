import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";

dotenv.config();

import connectDB from "./config/db.js";
import { protect } from "./middleware/authMiddleware.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";

import authRoutes from "./routes/authRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";
import clientRoutes from "./routes/clientRoutes.js";
import templateRoutes from "./routes/templateRoutes.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";

const app = express();
const PORT = process.env.PORT || 8000;

// Render runs behind a proxy; required for secure cookies
app.set("trust proxy", 1);

// Database
connectDB();

// Security
app.use(helmet());

// CORS: CLIENT_URL can hold several origins separated by commas
// CLIENT_URL can hold several origins separated by commas
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim().replace(/\/$/, ""));

// Any Vercel URL of this project (production, branch and preview deployments)
const vercelPattern = /^https:\/\/frontend-[a-z0-9-]+-abduls-projects-3d0b0d15\.vercel\.app$/;

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin) || vercelPattern.test(origin)) {
        return cb(null, true);
      }
      cb(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);



// Middlewares
app.use(express.json());
app.use(cookieParser());

// Home route
app.get("/", (req, res) => {
  res.send("Billing API running");
});

// Public routes
app.use("/api/auth", authRoutes);

// Protected routes
app.use("/api/company", protect, companyRoutes);
app.use("/api/clients", protect, clientRoutes);
app.use("/api/templates", protect, templateRoutes);
app.use("/api/services", protect, serviceRoutes);
app.use("/api/invoices", protect, invoiceRoutes);
app.use("/api/payments", protect, paymentRoutes);
app.use("/api/reports", protect, reportRoutes);

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});