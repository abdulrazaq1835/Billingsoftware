import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import api from "../api/axios";
import Modal from "../components/Modal";
import { money, fmtDate } from "../utils/format";

const inputClass = "w-full border border-gray-300 rounded-md px-3 py-2.5";

const emptyForm = {
  invoice: "",
  amount: "",
  paymentDate: new Date().toISOString().slice(0, 10),
  paymentMode: "bank",
  referenceNumber: "",
  remarks: ""
};

export default function Payments() {
  const [payments, setPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () =>
    api
      .get("/payments")
      .then((res) => setPayments(res.data))
      .catch(() => toast.error("Could not load payments"));

  const loadInvoices = () =>
    api
      .get("/invoices")
      .then((res) => setInvoices(res.data.filter((i) => i.status !== "paid")))
      .catch(() => {});

  useEffect(() => {
    load();
    loadInvoices();
  }, []);

  const selected = invoices.find((i) => i._id === form.invoice);
  const balance = selected ? selected.grandTotal - selected.paidAmount : 0;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/payments", { ...form, amount: Number(form.amount) });
      toast.success("Payment saved");
      setOpen(false);
      setForm(emptyForm);
      load();
      loadInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save payment");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this payment?")) return;
    try {
      await api.delete(`/payments/${id}`);
      toast.success("Payment deleted");
      load();
      loadInvoices();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete");
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Payments</h1>
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded"
        >
          <FiPlus size={18} /> Add Payment
        </button>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100 text-gray-600">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Bill No.</th>
              <th className="p-3">Client</th>
              <th className="p-3">Mode</th>
              <th className="p-3">Reference</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p._id} className="border-t">
                <td className="p-3">{fmtDate(p.paymentDate)}</td>
                <td className="p-3 font-medium">{p.invoice?.invoiceNumber}</td>
                <td className="p-3">{p.client?.clientName}</td>
                <td className="p-3 capitalize">{p.paymentMode}</td>
                <td className="p-3">{p.referenceNumber || "-"}</td>
                <td className="p-3 text-right">{money(p.amount)}</td>
                <td className="p-3">
                  <button onClick={() => remove(p._id)} className="flex items-center gap-1 text-red-600 font-medium">
                    <FiTrash2 size={15} /> Delete
                  </button>
                </td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr>
                <td colSpan="7" className="p-6 text-center text-gray-500">No payments found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {open && (
        <Modal title="Add Payment" onClose={() => setOpen(false)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm mb-1">Bill</label>
              <select name="invoice" value={form.invoice} onChange={handleChange} className={inputClass} required>
                <option value="">Select bill</option>
                {invoices.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.invoiceNumber} - {i.client?.clientName} ({money(i.grandTotal - i.paidAmount)} due)
                  </option>
                ))}
              </select>
              {selected && <p className="text-xs text-gray-500 mt-1">Pending balance: {money(balance)}</p>}
            </div>

            <div>
              <label className="block text-sm mb-1">Amount</label>
              <input type="number" min="1" name="amount" value={form.amount} onChange={handleChange} className={inputClass} required />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm mb-1">Date</label>
                <input type="date" name="paymentDate" value={form.paymentDate} onChange={handleChange} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm mb-1">Mode</label>
                <select name="paymentMode" value={form.paymentMode} onChange={handleChange} className={inputClass}>
                  <option value="bank">Bank</option>
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                  <option value="cheque">Cheque</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm mb-1">Reference number</label>
              <input name="referenceNumber" value={form.referenceNumber} onChange={handleChange} className={inputClass} />
            </div>

            <div>
              <label className="block text-sm mb-1">Remarks</label>
              <input name="remarks" value={form.remarks} onChange={handleChange} className={inputClass} />
            </div>

            <button
              disabled={busy}
              className="w-full bg-primary hover:bg-primary-dark text-white rounded-md py-2.5 font-medium disabled:opacity-60"
            >
              {busy ? "Saving..." : "Save Payment"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}