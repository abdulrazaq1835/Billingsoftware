
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";

const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// Cookie configuration
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

// POST /api/auth/setup
export const setupAdmin = async (req, res) => {
  try {
    const count = await Admin.countDocuments();

    if (count > 0) {
      return res.status(403).json({ message: "Admin already exists" });
    }

    const { email, password } = req.body;

    const admin = await Admin.create({ email, password });

    res.status(201).json({
      message: "Admin created",
      email: admin.email,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password required",
      });
    }

    const admin = await Admin.findOne({
      email: email.toLowerCase(),
    }).select("+password");

    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = signToken(admin._id);

    res.cookie("token", token, cookieOptions);

    res.json({
      message: "Login successful",
      email: admin.email,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/auth/logout
export const logout = (req, res) => {
  res.clearCookie("token", cookieOptions);

  res.json({ message: "Logged out" });
};

// GET /api/auth/me
export const getMe = (req, res) => {
  res.json({ email: req.admin.email });
};
