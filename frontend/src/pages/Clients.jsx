import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  FiPlus,
  FiEdit2,
  FiUserX,
  FiTrash2
} from "react-icons/fi";

import api from "../api/axios";
import Modal from "../components/Modal";

const empty = {
  clientName: "",
  address: "",
  state: "",
  gstNumber: "",
  contactPerson: "",
  phone: "",
  email: ""
};

const fields = [
  { name: "clientName", label: "Client Name", required: true },
  { name: "address", label: "Address", required: true },
  { name: "state", label: "State", required: true },
  { name: "gstNumber", label: "GST Number" },
  { name: "contactPerson", label: "Contact Person" },
  { name: "phone", label: "Phone (10 digits)" },
  { name: "email", label: "Email", type: "email" }
];

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => {
    api.get("/clients")
      .then((res) => setClients(res.data))
      .catch((err) => {
        toast.error(
          err.response?.data?.message || "Failed to load clients"
        );
      });
  };

  useEffect(() => {
    load();
  }, []);

  const openAdd = () => {
    setForm(empty);
    setEditId(null);
    setOpen(true);
  };

  const openEdit = (c) => {
    setForm({
      clientName: c.clientName || "",
      address: c.address || "",
      state: c.state || "",
      gstNumber: c.gstNumber || "",
      contactPerson: c.contactPerson || "",
      phone: c.phone || "",
      email: c.email || ""
    });

    setEditId(c._id);
    setOpen(true);
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);

    const body = {};

    Object.entries(form).forEach(([k, v]) => {
      if (v !== "") body[k] = v;
    });

    try {
      if (editId) {
        await api.put(`/clients/${editId}`, body);
        toast.success("Client updated successfully");
      } else {
        await api.post("/clients", body);
        toast.success("Client added successfully");
      }

      setOpen(false);
      load();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Something went wrong"
      );
    } finally {
      setBusy(false);
    }
  };

  // Deactivate client (soft delete)
  const deactivate = async (id) => {
    if (!window.confirm("Deactivate this client?")) return;

    try {
      await api.delete(`/clients/${id}`);
      toast.success("Client deactivated");
      load();
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Something went wrong"
      );
    }
  };

  // Permanently delete client
  const deleteClient = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this client? This action cannot be undone."
    );

    if (!confirmed) return;

    try {
      await api.delete(`/clients/${id}`);
      toast.success("Client deleted successfully");
      load();
      // console.log("dleted");
      
    } catch (err) {
      toast.error(
        err.response?.data?.message || "Failed to delete client"
      );
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Clients</h1>

        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded"
        >
          <FiPlus size={18} />
          Add Client
        </button>
      </div>

      {/* Clients Table */}
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100 text-gray-600">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">State</th>
              <th className="p-3">GST No.</th>
              <th className="p-3">Phone</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {clients.map((c) => (
              <tr key={c._id} className="border-t">
                <td className="p-3 font-medium">
                  {c.clientName}
                </td>

                <td className="p-3">{c.state}</td>

                <td className="p-3">
                  {c.gstNumber || "-"}
                </td>

                <td className="p-3">
                  {c.phone || "-"}
                </td>

                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded text-xs ${
                      c.isActive
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {c.isActive ? "Active" : "Inactive"}
                  </span>
                </td>

                {/* Actions */}
                <td className="p-3">
                  <div className="flex items-center gap-4">

                    {/* Edit */}
                    <button
                      onClick={() => openEdit(c)}
                      className="flex items-center gap-1 text-primary font-medium"
                    >
                      <FiEdit2 size={15} />
                      Edit
                    </button>

                    {/* Deactivate */}
                    {c.isActive && (
                      <button
                        onClick={() => deactivate(c._id)}
                        className="flex items-center gap-1 text-orange-600 font-medium hover:text-orange-800"
                      >
                        <FiUserX size={15} />
                        Deactivate
                      </button>
                    )}

                    {/* Permanent Delete */}
                    <button
                      onClick={() => deleteClient(c._id)}
                      className="flex items-center gap-1 text-red-600 font-medium hover:text-red-800"
                    >
                      <FiTrash2 size={15} />
                      Delete
                    </button>

                  </div>
                </td>
              </tr>
            ))}

            {clients.length === 0 && (
              <tr>
                <td
                  colSpan="6"
                  className="p-6 text-center text-gray-500"
                >
                  No clients found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {open && (
        <Modal
          title={editId ? "Edit Client" : "Add Client"}
          onClose={() => setOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            {fields.map((f) => (
              <div key={f.name}>
                <label className="block text-sm mb-1">
                  {f.label}

                  {f.required && (
                    <span className="text-red-600"> *</span>
                  )}
                </label>

                <input
                  name={f.name}
                  type={f.type || "text"}
                  value={form[f.name]}
                  onChange={handleChange}
                  required={f.required}
                  className="w-full border border-gray-300 rounded-md px-3 py-2.5"
                />
              </div>
            ))}

            <button
              type="submit"
              disabled={busy}
              className="w-full bg-primary hover:bg-primary-dark text-white rounded-md py-2.5 font-medium disabled:opacity-60"
            >
              {busy ? "Saving..." : "Save"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
