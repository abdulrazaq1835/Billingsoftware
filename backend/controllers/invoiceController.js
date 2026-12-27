import Invoice from "../models/Invoice.js";
import ServiceRecord from "../models/ServiceRecord.js";
import Template from "../models/Template.js";
import Client from "../models/Client.js";
import Company from "../models/Company.js";
import { calculateBilling } from "../utils/billingCalculator.js";
import { generateInvoicePDF } from "../utils/generateInvoice.js";

// POST /api/invoices
// Body: { serviceRecordId, applyGST, applyDiscount, applyExtraCharges, dueDate, remarks }
export const createInvoice = async (req, res) => {
  try {
    const {
      serviceRecordId,
      applyGST = false,
      applyDiscount = false,
      applyExtraCharges = false,
      dueDate,
      remarks
    } = req.body;

    const record = await ServiceRecord.findById(serviceRecordId);
    if (!record) {
      return res.status(404).json({ message: "Service record not found" });
    }
    if (record.isInvoiced) {
      return res.status(400).json({ message: "Invoice already created for this record" });
    }

    const template = await Template.findById(record.template);
    const client = await Client.findById(record.client);
    const company = await Company.findOne();

    if (!template || !client) {
      return res.status(404).json({ message: "Template or client not found" });
    }
    if (!company) {
      return res.status(400).json({ message: "Please set up company details first" });
    }

    const result = calculateBilling({
      template,
      totalPersons: record.totalPersons,
      totalDuties: record.totalDuties,
      client,
      company,
      applyGST,
      applyDiscount,
      applyExtraCharges
    });

    const invoice = await Invoice.create({
      client: client._id,
      template: template._id,
      serviceRecord: record._id,
      periodStart: record.periodStart,
      periodEnd: record.periodEnd,
      periodLabel: record.periodLabel,
      dueDate,
      remarks,

      clientSnapshot: {
        clientName: client.clientName,
        address: client.address,
        state: client.state,
        gstNumber: client.gstNumber
      },

      companySnapshot: {
        companyName: company.companyName,
        address: company.address,
        state: company.state,
        gstNumber: company.gstNumber,
        panNumber: company.panNumber,
        bankDetails: company.bankDetails
      },

      ...result
    });

    record.isInvoiced = true;
    await record.save();

    res.status(201).json(invoice);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Invoice already exists for this record" });
    }
    res.status(400).json({ message: error.message });
  }
};

// GET /api/invoices?client=<id>&status=unpaid&from=2026-04-01&to=2026-12-31
export const getInvoices = async (req, res) => {
  try {
    const filter = {};
    if (req.query.client) filter.client = req.query.client;
    if (req.query.status) filter.status = req.query.status;

    if (req.query.from || req.query.to) {
      filter.invoiceDate = {};
      if (req.query.from) filter.invoiceDate.$gte = new Date(req.query.from);
      if (req.query.to) filter.invoiceDate.$lte = new Date(req.query.to);
    }

    const invoices = await Invoice.find(filter)
      .populate("client", "clientName")
      .sort({ createdAt: -1 });

    res.json(invoices);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/invoices/:id
export const getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id)
      .populate("client")
      .populate("serviceRecord");

    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    res.json(invoice);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/invoices/:id
// Only dueDate and remarks can be edited (changing amounts would break the accounts)
export const updateInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    if (req.body.dueDate !== undefined) invoice.dueDate = req.body.dueDate;
    if (req.body.remarks !== undefined) invoice.remarks = req.body.remarks;

    await invoice.save();
    res.json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE /api/invoices/:id
// Only allowed when no payment is received. The record becomes available for invoicing again.
export const deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }
    if (invoice.paidAmount > 0) {
      return res
        .status(400)
        .json({ message: "Payment already received, delete payments first" });
    }

    if (invoice.serviceRecord) {
      await ServiceRecord.findByIdAndUpdate(invoice.serviceRecord, { isInvoiced: false });
    }
    await invoice.deleteOne();

    res.json({ message: "Invoice deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/invoices/:id/pdf
export const downloadInvoicePDF = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ message: "Invoice not found" });
    }

    const fileName = invoice.invoiceNumber.replace(/\//g, "-");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${fileName}.pdf"`);

    generateInvoicePDF(invoice, res);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Shared helper: loads client, template and company, applies overrides,
// and runs the calculator. Nothing is saved here.
const buildBilling = async (body) => {
  const {
    clientId,
    templateId,
    totalPersons = 0,
    totalDuties = 0,
    applyGST = false,
    applyDiscount = false,
    applyExtraCharges = false,
    overrides = {}
  } = body;

  const client = await Client.findById(clientId);
  if (!client) throw new Error("Client not found");

  const template = await Template.findById(templateId);
  if (!template) throw new Error("Template not found");
  if (String(template.client) !== String(client._id)) {
    throw new Error("Template does not belong to this client");
  }

  const company = await Company.findOne();
  if (!company) throw new Error("Please set up company details first");

  // Work on a plain copy so the saved template is never changed
  const t = template.toObject();

  // Per-bill overrides (only affect this bill)
  if (overrides.billingType) t.billingType = overrides.billingType;
  if (overrides.rate !== undefined && overrides.rate !== "") {
    const rateKey = {
      perPerson: "perPersonRate",
      perDuty: "perDutyRate",
      perMonth: "perMonthRate"
    }[t.billingType];
    t.rates = { ...t.rates, [rateKey]: Number(overrides.rate) };
  }
  if (overrides.discount) t.discount = overrides.discount;
  if (overrides.extraCharges) t.extraCharges = overrides.extraCharges;
  if (overrides.gstRate !== undefined && overrides.gstRate !== "") {
    t.gstRate = Number(overrides.gstRate);
  }

  const result = calculateBilling({
    template: t,
    totalPersons: Number(totalPersons),
    totalDuties: Number(totalDuties),
    client,
    company,
    applyGST,
    applyDiscount,
    applyExtraCharges
  });

  return { client, template, company, result };
};

// POST /api/invoices/preview
export const previewInvoice = async (req, res) => {
  try {
    const { result } = await buildBilling(req.body);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// POST /api/invoices/quick
// Creates the ServiceRecord and the Invoice in one call.
export const quickInvoice = async (req, res) => {
  let record = null;
  try {
    const {
      periodStart,
      periodEnd,
      dueDate,
      remarks,
      totalPersons = 0,
      totalDuties = 0
    } = req.body;

    if (!periodStart || !periodEnd) {
      return res.status(400).json({ message: "Period start and end dates are required" });
    }

    // Calculate first, so nothing is saved if the inputs are invalid
    const { client, template, company, result } = await buildBilling(req.body);

    record = await ServiceRecord.create({
      client: client._id,
      template: template._id,
      periodStart,
      periodEnd,
      totalPersons: Number(totalPersons),
      totalDuties: Number(totalDuties),
      remarks,
      isInvoiced: true
    });

    const invoice = await Invoice.create({
      client: client._id,
      template: template._id,
      serviceRecord: record._id,
      periodStart: record.periodStart,
      periodEnd: record.periodEnd,
      periodLabel: record.periodLabel,
      dueDate,
      remarks,

      clientSnapshot: {
        clientName: client.clientName,
        address: client.address,
        state: client.state,
        gstNumber: client.gstNumber
      },

      companySnapshot: {
        companyName: company.companyName,
        address: company.address,
        state: company.state,
        gstNumber: company.gstNumber,
        panNumber: company.panNumber,
        bankDetails: company.bankDetails
      },

      ...result
    });

    res.status(201).json(invoice);
  } catch (error) {
    // Roll back the record if the invoice could not be created
    if (record) await ServiceRecord.findByIdAndDelete(record._id);

    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "A record for this client and period already exists" });
    }
    res.status(400).json({ message: error.message });
  }
};

// Shared helper for custom bills: no template needed.
// Service lines, extra charges, discount and GST rate all come from the request.
const buildCustomBilling = async (body) => {
  const {
    clientId,
    items = [],
    extraCharges = [],
    discount = { type: "fixed", value: 0 },
    gstRate = 18,
    applyGST = false,
    applyDiscount = false,
    applyExtraCharges = false
  } = body;

  const client = await Client.findById(clientId);
  if (!client) throw new Error("Client not found");

  const company = await Company.findOne();
  if (!company) throw new Error("Please set up company details first");

  const cleanItems = items.filter((i) => i.name && String(i.name).trim() !== "");
  if (cleanItems.length === 0) throw new Error("Add at least one service line");

  const result = calculateBilling({
    template: { extraCharges, discount, gstRate: Number(gstRate) },
    items: cleanItems,
    client,
    company,
    applyGST,
    applyDiscount,
    applyExtraCharges
  });

  return { client, company, result };
};

// POST /api/invoices/custom-preview
export const previewCustomInvoice = async (req, res) => {
  try {
    const { result } = await buildCustomBilling(req.body);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// POST /api/invoices/custom
// Body: preview fields + periodStart, periodEnd, dueDate, remarks
export const createCustomInvoice = async (req, res) => {
  try {
    const { periodStart, periodEnd, dueDate, remarks } = req.body;

    if (!periodStart || !periodEnd) {
      return res.status(400).json({ message: "Period start and end dates are required" });
    }

    const { client, company, result } = await buildCustomBilling(req.body);

    const label = new Date(periodStart).toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric"
    });

    const invoice = await Invoice.create({
      client: client._id,
      periodStart,
      periodEnd,
      periodLabel: label,
      dueDate,
      remarks,

      clientSnapshot: {
        clientName: client.clientName,
        address: client.address,
        state: client.state,
        gstNumber: client.gstNumber
      },

      companySnapshot: {
        companyName: company.companyName,
        address: company.address,
        state: company.state,
        gstNumber: company.gstNumber,
        panNumber: company.panNumber,
        bankDetails: company.bankDetails
      },

      ...result
    });

    res.status(201).json(invoice);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};