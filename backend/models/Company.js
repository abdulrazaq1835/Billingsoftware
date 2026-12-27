import mongoose from "mongoose";

const companySchema = new mongoose.Schema(
  {
    companyName: {
      type: String,
      required: true,
      trim: true
    },

    logo: {
      type: String,
      default: ""
    },

    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email"]
    },

    phone: {
      type: String,
      trim: true,
      match: [/^[6-9][0-9]{9}$/, "Invalid phone number (10 digits)"]
    },

    address: {
      type: String,
      required: true,
      trim: true
    },

    state: {
      type: String,
      required: true,
      trim: true
    },

    gstNumber: {
      type: String,
      trim: true,
      uppercase: true,
      match: [
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
        "Invalid GST number"
      ]
    },

    panNumber: {
      type: String,
      trim: true,
      uppercase: true,
      match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN number"]
    },

    bankDetails: {
      accountHolderName: { type: String, trim: true },
      bankName: { type: String, trim: true },
      accountNumber: {
        type: String,
        trim: true,
        match: [/^[0-9]{9,18}$/, "Invalid account number (9-18 digits)"]
      },
      ifscCode: {
        type: String,
        trim: true,
        uppercase: true,
        match: [/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code"]
      },
      branchName: { type: String, trim: true }
    }
  },
  {
    timestamps: true
  }
);

// Sirf ek Company allow karne ke liye
companySchema.pre("save", async function () {
  if (this.isNew) {
    const count = await mongoose.models.Company.countDocuments();
    if (count > 0) {
      throw new Error("Company already exists. Please update the existing company.");
    }
  }
});

const Company = mongoose.model("Company", companySchema);

export default Company;