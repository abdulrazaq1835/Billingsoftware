import ServiceRecord from "../models/ServiceRecord.js";
import Template from "../models/Template.js";

// POST /api/services
// Body: { client, template, periodStart, periodEnd, totalPersons, totalDuties, remarks }
export const createServiceRecord = async (req, res) => {
  try {
    const template = await Template.findById(req.body.template);
    if (!template) return res.status(404).json({ message: "Template not found" });

    // Template usi client ka hona chahiye
    if (String(template.client) !== String(req.body.client)) {
      return res.status(400).json({ message: "Template does not belong to this client" });
    }

    const record = await ServiceRecord.create(req.body);
    res.status(201).json(record);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Record for this period already exists" });
    }
    res.status(400).json({ message: error.message });
  }
};

// GET /api/services?client=<id>&isInvoiced=false
export const getServiceRecords = async (req, res) => {
  try {
    const filter = {};
    if (req.query.client) filter.client = req.query.client;
    if (req.query.isInvoiced) filter.isInvoiced = req.query.isInvoiced === "true";

    const records = await ServiceRecord.find(filter)
      .populate("client", "clientName")
      .populate("template", "templateName billingType")
      .sort({ periodStart: -1 });
    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/services/:id
export const getServiceRecordById = async (req, res) => {
  try {
    const record = await ServiceRecord.findById(req.params.id)
      .populate("client", "clientName")
      .populate("template");
    if (!record) return res.status(404).json({ message: "Record not found" });
    res.json(record);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/services/:id (invoice ban gaya to edit nahi hoga)
export const updateServiceRecord = async (req, res) => {
  try {
    const record = await ServiceRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: "Record not found" });
    if (record.isInvoiced) {
      return res.status(400).json({ message: "Invoice already created, cannot edit" });
    }

    // Ye fields edit nahi honge
    delete req.body.isInvoiced;
    delete req.body.client;

    Object.assign(record, req.body);
    await record.save();
    res.json(record);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE /api/services/:id
export const deleteServiceRecord = async (req, res) => {
  try {
    const record = await ServiceRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ message: "Record not found" });
    if (record.isInvoiced) {
      return res.status(400).json({ message: "Invoice already created, cannot delete" });
    }
    await record.deleteOne();
    res.json({ message: "Record deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};