import mongoose from "mongoose";

const serviceRecordSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
      required: true
    },

    template: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Template",
      required: true
    },

    // Billing period, jaise 01-11-2026 se 30-11-2026
    periodStart: {
      type: Date,
      required: true
    },

    periodEnd: {
      type: Date,
      required: true
    },

    // Display ke liye, jaise "Nov 2026" (backend auto-set karta hai)
    periodLabel: {
      type: String,
      trim: true
    },

    totalPersons: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },

    totalDuties: {
      type: Number,
      required: true,
      default: 0,
      min: 0
    },

    remarks: {
      type: String,
      trim: true,
      default: ""
    },

    // Is record par invoice ban chuka hai ya nahi
    isInvoiced: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);


serviceRecordSchema.pre("validate", function () {
  if (this.periodStart && this.periodEnd) {
    if (this.periodEnd < this.periodStart) {
      this.invalidate("periodEnd", "End date cannot be before start date");
    }

    this.periodLabel = this.periodStart.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric"
    });
  }
});


serviceRecordSchema.index(
  { client: 1, template: 1, periodStart: 1, periodEnd: 1 },
  { unique: true }
);

const ServiceRecord = mongoose.model("ServiceRecord", serviceRecordSchema);

export default ServiceRecord;