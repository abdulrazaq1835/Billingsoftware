import Payment from "../models/Payment.js";
import Invoice from "../models/Invoice.js";

const getStatus = (paid, total) => {
  if (paid <= 0) return "unpaid";
  if (paid >= total) return "paid";
  return "partial";
};

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

// POST /api/payments
// Body: { invoice, amount, paymentDate, paymentMode, referenceNumber, remarks }
export const createPayment = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.body.invoice);
    if (!invoice) return res.status(404).json({ message: "Invoice not found" });

    const amount = Number(req.body.amount);
    const balance = round2(invoice.grandTotal - invoice.paidAmount);

    if (!(amount > 0)) {
      return res.status(400).json({ message: "Amount must be greater than 0" });
    }
    if (amount > balance) {
      return res.status(400).json({ message: `Amount exceeds pending balance (₹${balance})` });
    }

    const payment = await Payment.create({
      ...req.body,
      amount,
      client: invoice.client
    });

    invoice.paidAmount = round2(invoice.paidAmount + amount);
    invoice.status = getStatus(invoice.paidAmount, invoice.grandTotal);
    await invoice.save();

    res.status(201).json({ payment, invoiceStatus: invoice.status, paidAmount: invoice.paidAmount });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// GET /api/payments?invoice=<id>&client=<id>
export const getPayments = async (req, res) => {
  try {
    const filter = {};
    if (req.query.invoice) filter.invoice = req.query.invoice;
    if (req.query.client) filter.client = req.query.client;

    const payments = await Payment.find(filter)
      .populate("invoice", "invoiceNumber grandTotal")
      .populate("client", "clientName")
      .sort({ paymentDate: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/payments/:id (galti se entry hui ho to, invoice ka balance wapas theek hota hai)
export const deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: "Payment not found" });

    const invoice = await Invoice.findById(payment.invoice);
    if (invoice) {
      invoice.paidAmount = Math.max(0, round2(invoice.paidAmount - payment.amount));
      invoice.status = getStatus(invoice.paidAmount, invoice.grandTotal);
      await invoice.save();
    }

    await payment.deleteOne();
    res.json({ message: "Payment deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};