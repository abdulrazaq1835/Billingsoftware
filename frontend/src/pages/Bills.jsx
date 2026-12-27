import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FiFileText, FiDownload, FiPlus, FiX } from "react-icons/fi";
import api from "../api/axios";
import { money } from "../utils/format";

const emptyItem = { name: "", type: "perPerson", quantity: "", rate: "" };

const typeOptions = [
  { value: "perPerson", label: "Per Person" },
  { value: "perDuty", label: "Per Duty" },
  { value: "perMonth", label: "Per Month" },
  { value: "fixed", label: "Fixed Amount" }
];

const inputClass = "w-full border border-gray-300 rounded-md px-3 py-2.5";

const SummaryRow = ({ label, value, bold }) => (
  <div
    className={`flex justify-between py-1.5 ${
      bold ? "font-bold text-lg border-t mt-2 pt-3" : "text-sm"
    }`}
  >
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

export default function Bills() {
  const [clients, setClients] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [clientId, setClientId] = useState("");

  const [items, setItems] = useState([{ ...emptyItem }]);
  const [extraCharges, setExtraCharges] = useState([]);
  const [discountType, setDiscountType] = useState("fixed");
  const [discountValue, setDiscountValue] = useState("");
  const [gstRate, setGstRate] = useState(18);

  const [periodStart, setPeriodStart] = useState("");
  const [periodEnd, setPeriodEnd] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [remarks, setRemarks] = useState("");

  const [applyGST, setApplyGST] = useState(false);
  const [applyDiscount, setApplyDiscount] = useState(false);
  const [applyExtraCharges, setApplyExtraCharges] = useState(false);

  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);

  // Load active clients when the page opens
  useEffect(() => {
    api
      .get("/clients")
      .then((res) => setClients(res.data.filter((c) => c.isActive)))
      .catch(() => toast.error("Could not load clients"));
  }, []);

  const handleClientChange = async (e) => {
    const id = e.target.value;
    setClientId(id);
    setTemplates([]);
    setPreview(null);
    setCreated(null);
    if (!id) return;

    try {
      const res = await api.get(`/templates?client=${id}`);
      setTemplates(res.data.filter((t) => t.isActive));
    } catch {
      toast.error("Could not load templates");
    }
  };

  // Optional shortcut: fill one line and the defaults from a saved template
  const fillFromTemplate = (templateId) => {
    const t = templates.find((x) => x._id === templateId);
    if (!t) return;

    const rateKey = {
      perPerson: "perPersonRate",
      perDuty: "perDutyRate",
      perMonth: "perMonthRate"
    }[t.billingType];

    const line = {
      name: t.templateName,
      type: t.billingType,
      quantity: t.billingType === "perMonth" ? 1 : "",
      rate: t.rates?.[rateKey] || ""
    };

    const onlyEmptyLine = items.length === 1 && !items[0].name && !items[0].rate;
    setItems(onlyEmptyLine ? [line] : [...items, line]);

    setExtraCharges((t.extraCharges || []).map((x) => ({ name: x.name, type: x.type, value: x.value })));
    setDiscountType(t.discount?.type || "fixed");
    setDiscountValue(t.discount?.value || "");
    setGstRate(t.gstRate ?? 18);
  };

  // Service lines
  const updateItem = (i, field, value) => {
    const list = [...items];
    list[i] = { ...list[i], [field]: value };
    if (field === "type" && (value === "perMonth" || value === "fixed")) {
      list[i].quantity = 1;
    }
    setItems(list);
  };
  const addItem = () => setItems([...items, { ...emptyItem }]);
  const removeItem = (i) => setItems(items.filter((_, idx) => idx !== i));

  // Extra charge rows
  const addExtra = () => setExtraCharges([...extraCharges, { name: "", type: "percent", value: "" }]);
  const updateExtra = (i, field, value) => {
    const list = [...extraCharges];
    list[i] = { ...list[i], [field]: value };
    setExtraCharges(list);
  };
  const removeExtra = (i) => setExtraCharges(extraCharges.filter((_, idx) => idx !== i));

  // Request body shared by preview and create
  const buildBody = () => ({
    clientId,
    items: items
      .filter((i) => i.name.trim() !== "")
      .map((i) => ({
        name: i.name,
        type: i.type,
        quantity: Number(i.quantity) || 0,
        rate: Number(i.rate) || 0
      })),
    extraCharges: extraCharges
      .filter((x) => x.name.trim() !== "" && x.value !== "")
      .map((x) => ({ name: x.name, type: x.type, value: Number(x.value) })),
    discount: { type: discountType, value: Number(discountValue) || 0 },
    gstRate: Number(gstRate) || 0,
    applyGST,
    applyDiscount,
    applyExtraCharges
  });

  const hasNamedItem = items.some((i) => i.name.trim() !== "");

  // Live preview: recalculate whenever an input changes
  useEffect(() => {
    if (!clientId || !hasNamedItem) {
      setPreview(null);
      return;
    }
    const timer = setTimeout(() => {
      api
        .post("/invoices/custom-preview", buildBody())
        .then((res) => setPreview(res.data))
        .catch((err) => {
          setPreview(null);
          toast.error(err.response?.data?.message || "Preview failed");
        });
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, items, extraCharges, discountType, discountValue, gstRate, applyGST, applyDiscount, applyExtraCharges]);

  const handleGenerate = async () => {
    if (!clientId) return toast.error("Select a client");
    if (!hasNamedItem) return toast.error("Add at least one service line");
    if (!periodStart || !periodEnd) return toast.error("Select the billing period");

    setBusy(true);
    try {
      const res = await api.post("/invoices/custom", {
        ...buildBody(),
        periodStart,
        periodEnd,
        dueDate: dueDate || undefined,
        remarks
      });
      setCreated(res.data);
      toast.success(`Bill ${res.data.invoiceNumber} created`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not create bill");
    } finally {
      setBusy(false);
    }
  };

  // Open the PDF in a new tab (the login cookie is sent with the request)
  const openPdf = async (id) => {
    try {
      const res = await api.get(`/invoices/${id}/pdf`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      window.open(url, "_blank");
    } catch {
      toast.error("Could not open PDF");
    }
  };

  const toggleClass = (on) =>
    `px-4 py-2 rounded-md text-sm font-medium border ${
      on
        ? "bg-primary text-white border-primary"
        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
    }`;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Create Bill</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow p-6 space-y-6">
          {/* Client and optional template */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm mb-1">Client</label>
              <select value={clientId} onChange={handleClientChange} className={inputClass}>
                <option value="">Select client</option>
                {clients.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.clientName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-1">Fill from template (optional)</label>
              <select
                value=""
                onChange={(e) => fillFromTemplate(e.target.value)}
                disabled={templates.length === 0}
                className={`${inputClass} disabled:bg-gray-100`}
              >
                <option value="">
                  {templates.length === 0 ? "No templates" : "Choose a template"}
                </option>
                {templates.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.templateName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Service lines */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium">Service Lines</label>
              <button
                type="button"
                onClick={addItem}
                className="text-sm text-primary font-medium flex items-center gap-1"
              >
                <FiPlus size={14} /> Add service line
              </button>
            </div>

            <div className="space-y-3">
              {items.map((it, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    value={it.name}
                    onChange={(e) => updateItem(i, "name", e.target.value)}
                    placeholder="Service name (e.g. Security Guard)"
                    className="col-span-12 md:col-span-4 border border-gray-300 rounded-md px-3 py-2"
                  />
                  <select
                    value={it.type}
                    onChange={(e) => updateItem(i, "type", e.target.value)}
                    className="col-span-5 md:col-span-3 border border-gray-300 rounded-md px-2 py-2"
                  >
                    {typeOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="0"
                    value={it.quantity}
                    onChange={(e) => updateItem(i, "quantity", e.target.value)}
                    placeholder="Qty"
                    className="col-span-3 md:col-span-2 border border-gray-300 rounded-md px-3 py-2"
                  />
                  <input
                    type="number"
                    min="0"
                    value={it.rate}
                    onChange={(e) => updateItem(i, "rate", e.target.value)}
                    placeholder="Rate"
                    className="col-span-3 md:col-span-2 border border-gray-300 rounded-md px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(i)}
                    disabled={items.length === 1}
                    className="col-span-1 text-red-600 disabled:opacity-30"
                    aria-label="Remove line"
                  >
                    <FiX size={18} />
                  </button>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Per Person uses persons as quantity, Per Duty uses duties. Per Month and Fixed use quantity 1.
            </p>
          </div>

          {/* Period */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm mb-1">Period Start</label>
              <input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm mb-1">Period End</label>
              <input type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm mb-1">Due Date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div>
            <label className="block text-sm mb-1">Remarks</label>
            <input value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inputClass} />
          </div>

          {/* Option buttons */}
          <div>
            <label className="block text-sm mb-2">Options</label>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setApplyGST(!applyGST)} className={toggleClass(applyGST)}>
                {applyGST ? "GST Added" : "Add GST"}
              </button>
              <button type="button" onClick={() => setApplyDiscount(!applyDiscount)} className={toggleClass(applyDiscount)}>
                {applyDiscount ? "Discount Added" : "Add Discount"}
              </button>
              <button type="button" onClick={() => setApplyExtraCharges(!applyExtraCharges)} className={toggleClass(applyExtraCharges)}>
                {applyExtraCharges ? "Extra Charges Added" : "Add Extra Charges"}
              </button>
            </div>
          </div>

          {/* GST rate */}
          {applyGST && (
            <div className="max-w-xs">
              <label className="block text-sm mb-1">GST Rate (%)</label>
              <input type="number" min="0" value={gstRate} onChange={(e) => setGstRate(e.target.value)} className={inputClass} />
            </div>
          )}

          {/* Discount */}
          {applyDiscount && (
            <div className="max-w-md">
              <label className="block text-sm mb-1">Discount</label>
              <div className="flex gap-3">
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2.5"
                >
                  <option value="fixed">Fixed</option>
                  <option value="percent">Percent</option>
                </select>
                <input
                  type="number"
                  min="0"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder="0"
                  className={inputClass}
                />
              </div>
            </div>
          )}

          {/* Extra charges */}
          {applyExtraCharges && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium">Extra Charges</label>
                <button
                  type="button"
                  onClick={addExtra}
                  className="text-sm text-primary font-medium flex items-center gap-1"
                >
                  <FiPlus size={14} /> Add
                </button>
              </div>
              <div className="space-y-2">
                {extraCharges.map((x, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <input
                      value={x.name}
                      onChange={(e) => updateExtra(i, "name", e.target.value)}
                      placeholder="Name (e.g. Service Charge)"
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
                    <button type="button" onClick={() => removeExtra(i)} className="text-red-600" aria-label="Remove">
                      <FiX size={18} />
                    </button>
                  </div>
                ))}
                {extraCharges.length === 0 && (
                  <p className="text-xs text-gray-500">No extra charges added yet</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Live preview */}
        <div className="bg-white rounded-lg shadow p-6 h-fit">
          <h2 className="font-bold text-lg mb-3">Bill Summary</h2>

          {!preview && (
            <p className="text-sm text-gray-500">
              Select a client and add a service line to see the total.
            </p>
          )}

          {preview && (
            <div>
              {preview.items?.map((i, idx) => (
                <SummaryRow key={idx} label={`${i.name} (${i.quantity} x ${money(i.rate)})`} value={money(i.amount)} />
              ))}
              <SummaryRow label="Basic Amount" value={money(preview.basicAmount)} />
              {preview.extraCharges?.items?.map((i, idx) => (
                <SummaryRow key={idx} label={i.name} value={money(i.amount)} />
              ))}
              {preview.discount?.amount > 0 && (
                <SummaryRow label="Discount" value={"- " + money(preview.discount.amount)} />
              )}
              <SummaryRow label="Taxable Amount" value={money(preview.taxableAmount)} />
              {preview.gst?.igst > 0 && (
                <SummaryRow label={`IGST (${preview.gst.rate}%)`} value={money(preview.gst.igst)} />
              )}
              {preview.gst?.cgst > 0 && (
                <SummaryRow label={`CGST (${preview.gst.rate / 2}%)`} value={money(preview.gst.cgst)} />
              )}
              {preview.gst?.sgst > 0 && (
                <SummaryRow label={`SGST (${preview.gst.rate / 2}%)`} value={money(preview.gst.sgst)} />
              )}
              <SummaryRow label="Grand Total" value={money(preview.grandTotal)} bold />
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={busy || !preview}
            className="w-full mt-5 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white rounded-md py-3 font-medium disabled:opacity-60"
          >
            <FiFileText size={18} />
            {busy ? "Generating..." : "Generate Bill"}
          </button>

          {created && (
            <div className="mt-4 p-3 bg-green-50 rounded text-sm">
              <p className="font-medium text-green-800">Bill {created.invoiceNumber} created</p>
              <button
                onClick={() => openPdf(created._id)}
                className="mt-2 flex items-center gap-2 text-primary font-medium"
              >
                <FiDownload size={16} /> Open PDF
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}