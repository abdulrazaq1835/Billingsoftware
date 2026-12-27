import mongoose from "mongoose";
import Counter from "./Counter.js";

const invoiceSchema = new mongoose.Schema(
  {
    // Auto-generated, e.g. INV/2026-27/0001
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    invoiceDate: {
      type: Date,
      default: Date.now
    },

    dueDate: {
      type: Date
    },

    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true
    },

    // Optional: custom bills do not need a template
    template: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Template"
    },

    // One invoice per service record (old flow only; custom bills have none)
    serviceRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceRecord",
      unique: true,
      sparse: true
    },

    // Billing period
    periodStart: { type: Date, required: true },
    periodEnd: { type: Date, required: true },
    periodLabel: { type: String, trim: true },

    // Snapshots: later changes to client/company must not alter old invoices
    clientSnapshot: {
      clientName: String,
      address: String,
      state: String,
      gstNumber: String
    },

    companySnapshot: {
      companyName: String,
      address: String,
      state: String,
      gstNumber: String,
      panNumber: String,
      bankDetails: {
        accountHolderName: String,
        bankName: String,
        accountNumber: String,
        ifscCode: String,
        branchName: String
      }
    },

    // Billing details (snapshot of rates at the time of billing)
    billingType: {
      type: String,
      enum: ["perPerson", "perDuty", "perMonth", "custom"],
      default: "custom"
    },

    // Service lines for custom bills
    items: [
      {
        name: { type: String, trim: true, required: true },
        type: {
          type: String,
          enum: ["perPerson", "perDuty", "perMonth", "fixed"],
          default: "fixed"
        },
        quantity: { type: Number, default: 1, min: 0 },
        rate: { type: Number, default: 0, min: 0 },
        amount: { type: Number, default: 0, min: 0 }
      }
    ],

    totalPersons: { type: Number, default: 0, min: 0 },
    totalDuties: { type: Number, default: 0, min: 0 },
    rate: { type: Number, default: 0, min: 0 },

    basicAmount: { type: Number, default: 0, min: 0 },

    // Button flags (Add GST / Discount / Extra Charges)
    applyExtraCharges: { type: Boolean, default: false },
    applyDiscount: { type: Boolean, default: false },
    applyGST: { type: Boolean, default: false },

    extraCharges: {
      items: [
        {
          name: String,
          type: { type: String, enum: ["fixed", "percent"] },
          value: Number,
          amount: Number
        }
      ],
      total: { type: Number, default: 0 }
    },

    discount: {
      type: { type: String, enum: ["fixed", "percent"], default: "fixed" },
      value: { type: Number, default: 0 },
      amount: { type: Number, default: 0 }
    },

    // After discount and extra charges, before GST
    taxableAmount: { type: Number, default: 0 },

    gst: {
      rate: { type: Number, default: 0 },
      cgst: { type: Number, default: 0 },
      sgst: { type: Number, default: 0 },
      igst: { type: Number, default: 0 },
      total: { type: Number, default: 0 }
    },

    grandTotal: { type: Number, required: true, default: 0 },

    // Payment tracking
    paidAmount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["unpaid", "partial", "paid"],
      default: "unpaid"
    },

    remarks: { type: String, trim: true, default: "" }
  },
  {
    timestamps: true
  }
);

// Auto-generate the invoice number (financial year, April to March)
invoiceSchema.pre("validate", async function () {
  if (!this.isNew || this.invoiceNumber) return;

  const date = this.invoiceDate || new Date();
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = Jan, 3 = April

  const startYear = month >= 3 ? year : year - 1;
  const fy = `${startYear}-${String(startYear + 1).slice(-2)}`;

  const counter = await Counter.findOneAndUpdate(
    { _id: `invoice-${fy}` },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  this.invoiceNumber = `INV/${fy}/${String(counter.seq).padStart(4, "0")}`;
});

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;