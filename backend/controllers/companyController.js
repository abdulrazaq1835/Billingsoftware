import Company from "../models/Company.js";

// POST /api/company (sirf pehli baar)
export const createCompany = async (req, res) => {
  try {
    const existing = await Company.findOne();
    if (existing) {
      return res.status(400).json({ message: "Company already exists. Update it instead." });
    }
    const company = await Company.create(req.body);
    res.status(201).json(company);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// GET /api/company
export const getCompany = async (req, res) => {
  try {
    const company = await Company.findOne();
    if (!company) return res.status(404).json({ message: "Company not set up yet" });
    res.json(company);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/company
export const updateCompany = async (req, res) => {
  try {
    const company = await Company.findOne();
    if (!company) return res.status(404).json({ message: "Company not set up yet" });

    Object.assign(company, req.body);
    await company.save();
    res.json(company);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};