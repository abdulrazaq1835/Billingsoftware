import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FiPlus, FiEdit2, FiTrash2, FiX } from "react-icons/fi";
import api from "../api/axios";
import Modal from "../components/Modal";
import { money } from "../utils/format";

const emptyForm = {
  client: "",
  templateName: "",
  billingType: "perPerson",
  perPersonRate: "",
  perDutyRate: "",
  perMonthRate: "",
  gstRate: 18,
  discountType: "fixed",
  discountValue: "",
  extraCharges: []
};

const rateField = {
  perPerson: { key: "perPersonRate", label: "Rate per person (per month)" },
  perDuty: { key: "perDutyRate", label: "Rate per duty" },
  perMonth: { key: "perMonthRate", label: "Fixed monthly amount" }
};

const typeLabel = {
  perPerson: "Per Person",
  perDuty: "Per Duty",
  perMonth: "Per Month"
};

export default function Templates() {
  const [templates, setTemplates] = useState([]);
  const [clients, setClients] = useState([]);
  const [filterClient, setFilterClient] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => {
    const url = filterClient ? `/templates?client=${filterClient}` : "/templates";
    api
      .get(url)
      .then((res) => setTemplates(res.data))
      .catch(() => toast.error("Could not load templates"));
  };

  useEffect(() => {
    api
      .get("/clients")
      .then((res) => setClients(res.data.filter((c) => c.isActive)))
      .catch(() => toast.error("Could not load clients"));
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterClient]);

  const openAdd = () => {
    setForm({ ...emptyForm, client: filterClient });
    setEditId(null);
    setOpen(true);
  };

  const openEdit = (t) => {
    setForm({
      client: t.client?._id || t.client,
      templateName: t.templateName || "",
      billingType: t.billingType,
      perPersonRate: t.rates?.perPersonRate || "",
      perDutyRate: t.rates?.perDutyRate || "",
      perMonthRate: t.rates?.perMonthRate || "",
      gstRate: t.gstRate ?? 18,
      discountType: t.discount?.type || "fixed",
      discountValue: t.discount?.value || "",
      extraCharges: (t.extraCharges || []).map((e) => ({
        name: e.name,
        type: e.type,
        value: e.value
      }))
    });
    setEditId(t._id);
    setOpen(true);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Extra charge rows
  const addExtra = () =>
    setForm({
      ...form,
      extraCharges: [...form.extraCharges, { name: "", type: "percent", value: "" }]
    });

  const updateExtra = (i, field, value) => {
    const list = [...form.extraCharges];
    list[i] = { ...list[i], [field]: value };
    setForm({ ...form, extraCharges: list });
  };

  const removeExtra = (i) =>
    setForm({ ...form, extraCharges: form.extraCharges.filter((_, idx) => idx !== i) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.client) return toast.error("Select a client");

    const body = {
      client: form.client,
      templateName: form.templateName || "Default",
      billingType: form.billingType,
      rates: {
        perPersonRate: Number(form.perPersonRate) || 0,
        perDutyRate: Number(form.perDutyRate) || 0,
        perMonthRate: Number(form.perMonthRate) || 0
      },
      gstRate: Number(form.gstRate) || 0,
      discount: { type: form.discountType, value: Number(form.discountValue) || 0 },
      extraCharges: form.extraCharges
        .filter((x) => x.name && x.value !== "")
        .map((x) => ({ name: x.name, type: x.type, value: Number(x.value) }))
    };

    setBusy(true);
    try {
      if (editId) await api.put(`/templates/${editId}`, body);
      else await api.post("/templates", body);
      toast.success(editId ? "Template updated" : "Template added");
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const deactivate = async (id) => {
    if (!window.confirm("Deactivate this template?")) return;
    try {
      await api.delete(`/templates/${id}`);
      toast.success("Template deactivated");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Something went wrong");
    }
  };

  const currentRate = (t) => {
    const key = rateField[t.billingType]?.key;
    return money(t.rates?.[key]);
  };

  const inputClass = "w-full border border-gray-300 rounded-md px-3 py-2.5";

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Templates</h1>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded"
        >
          <FiPlus size={18} /> Add Template
        </button>
      </div>

      <div className="mb-4 max-w-xs">
        <select
          value={filterClient}
          onChange={(e) => setFilterClient(e.target.value)}
          className={inputClass}
        >
          <option value="">All clients</option>
          {clients.map((c) => (
            <option key={c._id} value={c._id}>
              {c.clientName}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100 text-gray-600">
            <tr>
              <th className="p-3">Client</th>
              <th className="p-3">Template</th>
              <th className="p-3">Billing Type</th>
              <th className="p-3 text-right">Rate</th>
              <th className="p-3 text-right">GST %</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t._id} className="border-t">
                <td className="p-3 font-medium">{t.client?.clientName}</td>
                <td className="p-3">{t.templateName}</td>
                <td className="p-3">{typeLabel[t.billingType]}</td>
                <td className="p-3 text-right">{currentRate(t)}</td>
                <td className="p-3 text-right">{t.gstRate}%</td>
                <td className="p-3">
                  <span
                    className={`px-2 py-0.5 rounded text-xs ${
                      t.isActive ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"
                    }`}
                  >
                    {t.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => openEdit(t)}
                      className="flex items-center gap-1 text-primary font-medium"
                    >
                      <FiEdit2 size={15} /> Edit
                    </button>
                    {t.isActive && (
                      <button
                        onClick={() => deactivate(t._id)}
                        className="flex items-center gap-1 text-red-600 font-medium"
                      >
                        <FiTrash2 size={15} /> Deactivate
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {templates.length === 0 && (
              <tr>
                <td colSpan="7" className="p-6 text-center text-gray-500">
                  No templates found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {open && (
        <Modal title={editId ? "Edit Template" : "Add Template"} onClose={() => setOpen(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">
                Client <span className="text-red-600">*</span>
              </label>
              <select
                name="client"
                value={form.client}
                onChange={handleChange}
                disabled={!!editId}
                className={`${inputClass} disabled:bg-gray-100`}
                required
              >
                <option value="">Select client</option>
                {clients.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.clientName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm mb-1">Template Name</label>
              <input
                name="templateName"
                value={form.templateName}
                onChange={handleChange}
                placeholder="e.g. Guard Service"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-sm mb-1">Billing Type</label>
              <select
                name="billingType"
                value={form.billingType}
                onChange={handleChange}
                className={inputClass}
              >
                <option value="perPerson">Per Person (persons x rate)</option>
                <option value="perDuty">Per Duty (duties x rate)</option>
                <option value="perMonth">Per Month (fixed amount)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm mb-1">{rateField[form.billingType].label}</label>
              <input
                type="number"
                min="0"
                name={rateField[form.billingType].key}
                value={form[rateField[form.billingType].key]}
                onChange={handleChange}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label className="block text-sm mb-1">GST Rate (%)</label>
              <input
                type="number"
                min="0"
                name="gstRate"
                value={form.gstRate}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            {/* Discount */}
            <div>
              <label className="block text-sm mb-1">Discount (applied when the button is on)</label>
              <div className="flex gap-3">
                <select
                  name="discountType"
                  value={form.discountType}
                  onChange={handleChange}
                  className="border border-gray-300 rounded-md px-3 py-2.5"
                >
                  <option value="fixed">Fixed</option>
                  <option value="percent">Percent</option>
                </select>
                <input
                  type="number"
                  min="0"
                  name="discountValue"
                  value={form.discountValue}
                  onChange={handleChange}
                  placeholder="0"
                  className={inputClass}
                />
              </div>
            </div>

            {/* Extra charges */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-sm">Extra Charges</label>
                <button
                  type="button"
                  onClick={addExtra}
                  className="text-sm text-primary font-medium flex items-center gap-1"
                >
                  <FiPlus size={14} /> Add
                </button>
              </div>
              <div className="space-y-2">
                {form.extraCharges.map((x, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      value={x.name}
                      onChange={(e) => updateExtra(i, "name", e.target.value)}
                      placeholder="Name"
                      className="flex-1 border border-gray-300 rounded-md px-3 py-2"
                    />
                    <select
                      value={x.type}
                      onChange={(e) => updateExtra(i, "type", e.target.value)}
                      className="border border-gray-300 rounded-md px-2 py-2"
                    >
                      <option value="percent">%</option>
                      <option value="fixed">Fixed</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      value={x.value}
                      onChange={(e) => updateExtra(i, "value", e.target.value)}
                      placeholder="Value"
                      className="w-24 border border-gray-300 rounded-md px-3 py-2"
                    />
                    <button
                      type="button"
                      onClick={() => removeExtra(i)}
                      className="text-red-600"
                      aria-label="Remove"
                    >
                      <FiX size={18} />
                    </button>
                  </div>
                ))}
                {form.extraCharges.length === 0 && (
                  <p className="text-xs text-gray-500">No extra charges</p>
                )}
              </div>
            </div>

            <button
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