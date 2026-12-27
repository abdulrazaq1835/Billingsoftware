import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { money } from "../utils/format";

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const tabs = [
  { id: "pending", label: "Pending" },
  { id: "monthly", label: "Monthly" },
  { id: "gst", label: "GST" }
];

const inputClass = "border border-gray-300 rounded-md px-3 py-2";
const th = "p-3";

export default function Report() {
  const [tab, setTab] = useState("pending");
  const [year, setYear] = useState(new Date().getFullYear());
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    let url = "/reports/pending";
    if (tab === "monthly") url = `/reports/monthly?year=${year}`;
    if (tab === "gst") {
      const p = new URLSearchParams();
      if (from) p.append("from", from);
      if (to) p.append("to", to);
      url = `/reports/gst?${p.toString()}`;
    }

    // Ignore responses that arrive after the tab has changed
    let cancelled = false;
    setData(null);

    api
      .get(url)
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch(() => {
        if (!cancelled) toast.error("Could not load report");
      });

    return () => {
      cancelled = true;
    };
  }, [tab, year, from, to]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Reports</h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-md text-sm font-medium border ${
              tab === t.id
                ? "bg-primary text-white border-primary"
                : "bg-white text-gray-700 border-gray-300"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      {tab === "monthly" && (
        <div className="mb-4">
          <input
            type="number"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className={`${inputClass} w-32`}
          />
        </div>
      )}

      {tab === "gst" && (
        <div className="flex gap-3 mb-4">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputClass} />
        </div>
      )}

      {!data && <p className="text-gray-500">Loading...</p>}

      {/* Pending */}
      {data && tab === "pending" && data.clients && (
        <div className="bg-white rounded shadow overflow-x-auto">
          <div className="p-4 border-b font-bold text-red-600">
            Total Pending: {money(data.totalPending)}
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600">
              <tr>
                <th className={th}>Client</th>
                <th className={`${th} text-right`}>Bills</th>
                <th className={`${th} text-right`}>Billed</th>
                <th className={`${th} text-right`}>Paid</th>
                <th className={`${th} text-right`}>Pending</th>
              </tr>
            </thead>
            <tbody>
              {data.clients.map((c) => (
                <tr key={c.clientId} className="border-t">
                  <td className="p-3 font-medium">{c.clientName}</td>
                  <td className="p-3 text-right">{c.invoiceCount}</td>
                  <td className="p-3 text-right">{money(c.totalBilled)}</td>
                  <td className="p-3 text-right">{money(c.totalPaid)}</td>
                  <td className="p-3 text-right text-red-600 font-medium">{money(c.pending)}</td>
                </tr>
              ))}
              {data.clients.length === 0 && (
                <tr>
                  <td colSpan="5" className="p-6 text-center text-gray-500">
                    Nothing pending
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Monthly */}
      {data && tab === "monthly" && data.months && (
        <div className="bg-white rounded shadow overflow-x-auto">
          <div className="p-4 border-b font-medium">
            Billed: {money(data.totalBilled)} | Received: {money(data.totalReceived)}
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600">
              <tr>
                <th className={th}>Month</th>
                <th className={`${th} text-right`}>Bills</th>
                <th className={`${th} text-right`}>Billed</th>
                <th className={`${th} text-right`}>Received</th>
              </tr>
            </thead>
            <tbody>
              {data.months.map((m) => (
                <tr key={m.month} className="border-t">
                  <td className="p-3 font-medium">{monthNames[m.month - 1]}</td>
                  <td className="p-3 text-right">{m.invoiceCount}</td>
                  <td className="p-3 text-right">{money(m.billed)}</td>
                  <td className="p-3 text-right">{money(m.received)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* GST */}
      {data && tab === "gst" && data.summary && (
        <div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            {[
              ["Taxable", data.summary.taxableAmount],
              ["CGST", data.summary.cgst],
              ["SGST", data.summary.sgst],
              ["IGST", data.summary.igst]
            ].map(([label, value]) => (
              <div key={label} className="bg-white rounded shadow p-4 border-t-4 border-primary">
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-lg font-bold">{money(value)}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded shadow overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 text-gray-600">
                <tr>
                  <th className={th}>Bill No.</th>
                  <th className={th}>Client</th>
                  <th className={`${th} text-right`}>Taxable</th>
                  <th className={`${th} text-right`}>GST</th>
                  <th className={`${th} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody>
                {(data.invoices || []).map((i) => (
                  <tr key={i._id} className="border-t">
                    <td className="p-3 font-medium">{i.invoiceNumber}</td>
                    <td className="p-3">{i.clientSnapshot?.clientName}</td>
                    <td className="p-3 text-right">{money(i.taxableAmount)}</td>
                    <td className="p-3 text-right">{money(i.gst?.total)}</td>
                    <td className="p-3 text-right">{money(i.grandTotal)}</td>
                  </tr>
                ))}
                {(!data.invoices || data.invoices.length === 0) && (
                  <tr>
                    <td colSpan="5" className="p-6 text-center text-gray-500">
                      No GST bills
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
} 