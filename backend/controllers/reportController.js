import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import Payment from "../models/Payment.js";
import Client from "../models/Client.js";

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// from/to query se date range banata hai (to date poore din tak)
const buildDateFilter = (from, to) => {
  if (!from && !to) return null;
  const range = {};
  if (from) range.$gte = new Date(from);
  if (to) {
    const end = new Date(to);
    end.setHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return range;
};

// 1. GET /api/reports/pending
// Kis client ka kitna paisa baaki hai
export const getPendingReport = async (req, res) => {
  try {
    const data = await Invoice.aggregate([
      { $match: { status: { $in: ["unpaid", "partial"] } } },
      {
        $group: {
          _id: "$client",
          invoiceCount: { $sum: 1 },
          totalBilled: { $sum: "$grandTotal" },
          totalPaid: { $sum: "$paidAmount" }
        }
      },
      {
        $lookup: {
          from: "clients",
          localField: "_id",
          foreignField: "_id",
          as: "client"
        }
      },
      { $unwind: "$client" },
      {
        $project: {
          _id: 0,
          clientId: "$_id",
          clientName: "$client.clientName",
          invoiceCount: 1,
          totalBilled: 1,
          totalPaid: 1,
          pending: { $subtract: ["$totalBilled", "$totalPaid"] }
        }
      },
      { $sort: { pending: -1 } }
    ]);

    const totalPending = round2(data.reduce((sum, d) => sum + d.pending, 0));
    res.json({ totalPending, clients: data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 2. GET /api/reports/monthly?year=2026
// Har mahine kitna bill bana aur kitna payment aaya
export const getMonthlyReport = async (req, res) => {
  try {
    const year = Number(req.query.year) || new Date().getFullYear();
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31, 23, 59, 59, 999);

    const billed = await Invoice.aggregate([
      { $match: { invoiceDate: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: { $month: "$invoiceDate" },
          invoiceCount: { $sum: 1 },
          billed: { $sum: "$grandTotal" }
        }
      }
    ]);

    const received = await Payment.aggregate([
      { $match: { paymentDate: { $gte: start, $lte: end } } },
      { $group: { _id: { $month: "$paymentDate" }, received: { $sum: "$amount" } } }
    ]);

    const months = Array.from({ length: 12 }, (_, i) => {
      const b = billed.find((x) => x._id === i + 1);
      const r = received.find((x) => x._id === i + 1);
      return {
        month: i + 1,
        invoiceCount: b?.invoiceCount || 0,
        billed: round2(b?.billed || 0),
        received: round2(r?.received || 0)
      };
    });

    res.json({
      year,
      totalBilled: round2(months.reduce((s, m) => s + m.billed, 0)),
      totalReceived: round2(months.reduce((s, m) => s + m.received, 0)),
      months
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. GET /api/reports/client/:id?from=2026-04-01&to=2026-12-31
// Ek client ka poora statement
export const getClientStatement = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ message: "Client not found" });

    const invoiceFilter = { client: client._id };
    const paymentFilter = { client: client._id };

    const invoiceRange = buildDateFilter(req.query.from, req.query.to);
    if (invoiceRange) {
      invoiceFilter.invoiceDate = invoiceRange;
      paymentFilter.paymentDate = invoiceRange;
    }

    const invoices = await Invoice.find(invoiceFilter)
      .select("invoiceNumber invoiceDate periodLabel grandTotal paidAmount status")
      .sort({ invoiceDate: 1 });

    const payments = await Payment.find(paymentFilter)
      .populate("invoice", "invoiceNumber")
      .select("amount paymentDate paymentMode referenceNumber invoice")
      .sort({ paymentDate: 1 });

    const totalBilled = round2(invoices.reduce((s, i) => s + i.grandTotal, 0));
    const totalPaid = round2(payments.reduce((s, p) => s + p.amount, 0));

    res.json({
      client: { id: client._id, clientName: client.clientName, gstNumber: client.gstNumber },
      totalBilled,
      totalPaid,
      balance: round2(totalBilled - totalPaid),
      invoices,
      payments
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. GET /api/reports/gst?from=2026-11-01&to=2026-11-30
// GST return ke liye CGST / SGST / IGST ka total
export const getGstReport = async (req, res) => {
  try {
    const match = { applyGST: true };
    const range = buildDateFilter(req.query.from, req.query.to);
    if (range) match.invoiceDate = range;

    const [summary] = await Invoice.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          invoiceCount: { $sum: 1 },
          taxableAmount: { $sum: "$taxableAmount" },
          cgst: { $sum: "$gst.cgst" },
          sgst: { $sum: "$gst.sgst" },
          igst: { $sum: "$gst.igst" },
          totalGst: { $sum: "$gst.total" },
          grandTotal: { $sum: "$grandTotal" }
        }
      },
      { $project: { _id: 0 } }
    ]);

    const invoices = await Invoice.find(match)
      .select("invoiceNumber invoiceDate clientSnapshot.clientName clientSnapshot.gstNumber taxableAmount gst grandTotal")
      .sort({ invoiceDate: 1 });

    res.json({
      summary: summary || {
        invoiceCount: 0, taxableAmount: 0, cgst: 0, sgst: 0, igst: 0, totalGst: 0, grandTotal: 0
      },
      invoices
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/reports/dashboard
export const getDashboard = async (req, res) => {
  try {
    const [totalClients, activeClients, totalInvoices, pendingAgg, recentInvoices] =
      await Promise.all([
        Client.countDocuments(),
        Client.countDocuments({ isActive: true }),
        Invoice.countDocuments(),
        Invoice.aggregate([
          { $match: { status: { $in: ["unpaid", "partial"] } } },
          {
            $group: {
              _id: null,
              pending: { $sum: { $subtract: ["$grandTotal", "$paidAmount"] } }
            }
          }
        ]),
        Invoice.find()
          .select("invoiceNumber invoiceDate grandTotal paidAmount status clientSnapshot.clientName")
          .sort({ createdAt: -1 })
          .limit(5)
      ]);

    res.json({
      totalClients,
      activeClients,
      totalInvoices,
      totalPending: pendingAgg[0]?.pending || 0,
      recentInvoices
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};