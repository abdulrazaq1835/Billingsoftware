import Template from "../models/Template.js";
import Client from "../models/Client.js";

// POST /api/templates
export const createTemplate = async (req, res) => {
  try {
    const client = await Client.findById(req.body.client);
    if (!client) return res.status(404).json({ message: "Client not found" });

    const template = await Template.create(req.body);
    res.status(201).json(template);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// GET /api/templates?client=<clientId>
export const getTemplates = async (req, res) => {
  try {
    const filter = req.query.client ? { client: req.query.client } : {};
    const templates = await Template.find(filter)
      .populate("client", "clientName")
      .sort({ createdAt: -1 });
    res.json(templates);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/templates/:id
export const getTemplateById = async (req, res) => {
  try {
    const template = await Template.findById(req.params.id).populate("client", "clientName");
    if (!template) return res.status(404).json({ message: "Template not found" });
    res.json(template);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/templates/:id
// Purane invoices nahi badlenge, kyunki invoice mein rate ka snapshot hai
export const updateTemplate = async (req, res) => {
  try {
    const template = await Template.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });
    if (!template) return res.status(404).json({ message: "Template not found" });
    res.json(template);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE /api/templates/:id  (inactive karta hai)
export const deactivateTemplate = async (req, res) => {
  try {
    const template = await Template.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!template) return res.status(404).json({ message: "Template not found" });
    res.json({ message: "Template deactivated", template });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};