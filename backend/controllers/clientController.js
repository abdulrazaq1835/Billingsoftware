
import Client from "../models/Client.js";
import Invoice from "../models/Invoice.js";

// POST /api/clients
export const createClient = async (req, res) => {
  try {
    const client = await Client.create(req.body);

    res.status(201).json({
      message: "Client created successfully",
      client
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// GET /api/clients
export const getClients = async (req, res) => {
  try {
    const clients = await Client.find().sort({ clientName: 1 });

    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/clients/:id
export const getClientById = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        message: "Client not found"
      });
    }

    res.json(client);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/clients/:id
export const updateClient = async (req, res) => {
  try {
    const client = await Client.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!client) {
      return res.status(404).json({
        message: "Client not found"
      });
    }

    res.json({
      message: "Client updated successfully",
      client
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// DELETE /api/clients/:id
export const deleteClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({
        message: "Client not found"
      });
    }

    // Check if client has invoices
    const hasInvoice = await Invoice.exists({
      client: client._id
    });

    if (hasInvoice) {
      // Soft delete
      client.isActive = false;
      await client.save();

      return res.json({
        message: "Client deactivated because invoices exist",
        client
      });
    }

    // Permanent delete if no invoice exists
    await Client.findByIdAndDelete(client._id);

    res.json({
      message: "Client permanently deleted"
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
