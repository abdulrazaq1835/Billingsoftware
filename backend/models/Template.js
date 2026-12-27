import mongoose from "mongoose";

const templateSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true
    },

    templateName: {
      type: String,
      trim: true,
      default: "Default"
    },

    billingType: {
      type: String,
      enum: ["perPerson", "perDuty", "perMonth"],
      required: true,
      default: "perDuty"
    },

    rates: {
      perPersonRate: { type: Number, default: 0, min: 0 },
      perDutyRate: { type: Number, default: 0, min: 0 },
      perMonthRate: { type: Number, default: 0, min: 0 }
    },

    extraCharges: [
      {
        name: { type: String, trim: true },
        type: { type: String, enum: ["fixed", "percent"], default: "fixed" },
        value: { type: Number, default: 0, min: 0 }
      }
    ],

    discount: {
      type: { type: String, enum: ["fixed", "percent"], default: "fixed" },
      value: { type: Number, default: 0, min: 0 }
    },

    gstRate: {
      type: Number,
      default: 18,
      min: 0
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

const Template = mongoose.model("Template", templateSchema);

export default Template;