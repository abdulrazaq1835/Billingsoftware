import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FiDownload, FiTrash2 } from "react-icons/fi";
import api from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import { money, fmtDate } from "../utils/format";

const inputClass = "w-full border border-gray-300 rounded-md px-3 py-2.5";

export default function Invoices() {
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [clientId, setClientId] = useState("");
  const [status, setStatus] = useState("");

  const load = () => {
    const params = new URLSearchParams();
    if (clientId) params.append("client", clientId);
    if (status) params.append("status", status);
    api
      .get(`/invoices?${params.toString()}`)
      .then((res) => setInvoices(res.data))
      .catch(() => toast.error("Could not load bills"));
  };

  useEffect(() => {
    api.get("/clients").then((res) => setClients(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, status]);

  const openPdf = async (id) => {
    try {
      const res = await api.get(`/invoices/${id}/pdf`, { responseType: "blob" });
      window.open(URL.createObjectURL(res.data), "_blank");
    } catch {
      toast.error("Could not open PDF");
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this bill?")) return;
    try {
      await api.delete(`/invoices/${id}`);
      toast.success("Bill deleted");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete");
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Invoices</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 max-w-2xl">
        <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputClass}>
          <option value="">All clients</option>
          {clients.map((c) => (
            <option key={c._id} value={c._id}>{c.clientName}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
          <option value="">All status</option>
          <option value="unpaid">Unpaid</option>
          <option value="partial">Partial</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-100 text-gray-600">
            <tr>
              <th className="p-3">Bill No.</th>
              <th className="p-3">Client</th>
              <th className="p-3">Date</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3 text-right">Paid</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv._id} className="border-t">
                <td className="p-3 font-medium">{inv.invoiceNumber}</td>
                <td className="p-3">{inv.client?.clientName || inv.clientSnapshot?.clientName}</td>
                <td className="p-3">{fmtDate(inv.invoiceDate)}</td>
                <td className="p-3 text-right">{money(inv.grandTotal)}</td>
                <td className="p-3 text-right">{money(inv.paidAmount)}</td>
                <td className="p-3"><StatusBadge status={inv.status} /></td>
                <td className="p-3">
                  <div className="flex items-center gap-4">
                    <button onClick={() => openPdf(inv._id)} className="flex items-center gap-1 text-primary font-medium">
                      <FiDownload size={15} /> PDF
                    </button>
                    {inv.paidAmount === 0 && (
                      <button onClick={() => remove(inv._id)} className="flex items-center gap-1 text-red-600 font-medium">
                        <FiTrash2 size={15} /> Delete
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr>
                <td colSpan="7" className="p-6 text-center text-gray-500">No bills found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}