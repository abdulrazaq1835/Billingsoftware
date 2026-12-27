import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema(
  {
    invoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: true
    },

    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true
    },

    amount: {
      type: Number,
      required: true,
      min: 1
    },

    paymentDate: {
      type: Date,
      default: Date.now
    },

    paymentMode: {
      type: String,
      enum: ["cash", "bank", "upi", "cheque", "other"],
      default: "bank"
    },

    // Transaction ID / cheque number
    referenceNumber: {
      type: String,
      trim: true
    },

    remarks: {
      type: String,
      trim: true,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

const Payment = mongoose.model("Payment", paymentSchema);

export default Payment;