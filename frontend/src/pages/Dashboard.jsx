import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiUsers, FiFileText, FiAlertCircle, FiPlus } from "react-icons/fi";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { money, fmtDate } from "../utils/format"
import StatusBadge from "../components/StatusBadge";

export default function Dashboard() {
  const { admin } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    api
      .get("/reports/dashboard")
      .then((res) => setData(res.data))
      .catch(() => setData({}));
  }, []);

  const stats = [
    {
      label: "Total Clients",
      value: data?.totalClients ?? "-",
      sub: data ? `${data.activeClients ?? 0} active` : "",
      icon: FiUsers,
      color: "text-primary"
    },
    {
      label: "Total Bills",
      value: data?.totalInvoices ?? "-",
      sub: "All time",
      icon: FiFileText,
      color: "text-primary"
    },
    {
      label: "Total Pending",
      value: data ? money(data.totalPending) : "-",
      sub: "Unpaid and partial bills",
      icon: FiAlertCircle,
      color: "text-red-600"
    }
  ];

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome, {admin?.email}</p>
        </div>
        <Link
          to="/bills"
          className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2.5 rounded"
        >
          <FiPlus size={18} /> Create Bill
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {stats.map(({ label, value, sub, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white rounded-lg shadow p-6 border-t-4 border-primary"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
                <p className="text-xs text-gray-400 mt-1">{sub}</p>
              </div>
              <Icon size={26} className={color} />
            </div>
          </div>
        ))}
      </div>

      {/* Recent bills */}
      <div className="bg-white rounded-lg shadow">
        <div className="flex justify-between items-center p-5 border-b">
          <h2 className="font-bold text-lg">Recent Bills</h2>
          <Link to="/bills" className="text-sm text-primary font-medium">
            Create new
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600">
              <tr>
                <th className="p-3">Bill No.</th>
                <th className="p-3">Client</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">Total</th>
                <th className="p-3 text-right">Paid</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.recentInvoices?.map((inv) => (
                <tr key={inv._id} className="border-t">
                  <td className="p-3 font-medium">{inv.invoiceNumber}</td>
                  <td className="p-3">{inv.clientSnapshot?.clientName}</td>
                  <td className="p-3">{fmtDate(inv.invoiceDate)}</td>
                  <td className="p-3 text-right">{money(inv.grandTotal)}</td>
                  <td className="p-3 text-right">{money(inv.paidAmount)}</td>
                  <td className="p-3">
                    <StatusBadge status={inv.status} />
                  </td>
                </tr>
              ))}
              {(!data?.recentInvoices || data.recentInvoices.length === 0) && (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-gray-500">
                    No bills yet
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}