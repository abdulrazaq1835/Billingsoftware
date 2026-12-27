import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios";

const inputClass = "w-full border border-gray-300 rounded-md px-3 py-2.5";

const empty = {
  companyName: "",
  email: "",
  phone: "",
  address: "",
  state: "",
  gstNumber: "",
  panNumber: "",
  accountHolderName: "",
  bankName: "",
  accountNumber: "",
  ifscCode: "",
  branchName: ""
};

const Field = ({ label, name, form, onChange, required, type = "text" }) => (
  <div>
    <label className="block text-sm mb-1">
      {label} {required && <span className="text-red-600">*</span>}
    </label>
    <input type={type} name={name} value={form[name]} onChange={onChange} required={required} className={inputClass} />
  </div>
);

export default function Company() {
  const [form, setForm] = useState(empty);
  const [exists, setExists] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get("/company")
      .then((res) => {
        const c = res.data;
        setExists(true);
        setForm({
          companyName: c.companyName || "",
          email: c.email || "",
          phone: c.phone || "",
          address: c.address || "",
          state: c.state || "",
          gstNumber: c.gstNumber || "",
          panNumber: c.panNumber || "",
          accountHolderName: c.bankDetails?.accountHolderName || "",
          bankName: c.bankDetails?.bankName || "",
          accountNumber: c.bankDetails?.accountNumber || "",
          ifscCode: c.bankDetails?.ifscCode || "",
          branchName: c.bankDetails?.branchName || ""
        });
      })
      .catch(() => setExists(false));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);

    const { accountHolderName, bankName, accountNumber, ifscCode, branchName, ...rest } = form;
    const body = {};
    Object.entries(rest).forEach(([k, v]) => {
      if (v !== "") body[k] = v;
    });
    const bank = {};
    Object.entries({ accountHolderName, bankName, accountNumber, ifscCode, branchName }).forEach(([k, v]) => {
      if (v !== "") bank[k] = v;
    });
    if (Object.keys(bank).length) body.bankDetails = bank;

    try {
      if (exists) await api.put("/company", body);
      else {
        await api.post("/company", body);
        setExists(true);
      }
      toast.success("Company details saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save");
    } finally {
      setBusy(false);
    }
  };

  const f = { form, onChange: handleChange };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Company Settings</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6 max-w-3xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Field label="Company Name" name="companyName" required {...f} />
          <Field label="State" name="state" required {...f} />
          <div className="md:col-span-2">
            <Field label="Address" name="address" required {...f} />
          </div>
          <Field label="Email" name="email" type="email" {...f} />
          <Field label="Phone (10 digits)" name="phone" {...f} />
          <Field label="GST Number" name="gstNumber" {...f} />
          <Field label="PAN Number" name="panNumber" {...f} />
        </div>

        <div>
          <h2 className="font-bold mb-3">Bank Details (printed on bills)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Field label="Account Holder Name" name="accountHolderName" {...f} />
            <Field label="Bank Name" name="bankName" {...f} />
            <Field label="Account Number" name="accountNumber" {...f} />
            <Field label="IFSC Code" name="ifscCode" {...f} />
            <Field label="Branch Name" name="branchName" {...f} />
          </div>
        </div>

        <button
          disabled={busy}
          className="bg-primary hover:bg-primary-dark text-white rounded-md px-8 py-2.5 font-medium disabled:opacity-60"
        >
          {busy ? "Saving..." : "Save"}
        </button>
      </form>
    </div>
  );
}