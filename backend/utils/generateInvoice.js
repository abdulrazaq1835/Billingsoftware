import PDFDocument from "pdfkit";

const money = (n) =>
  "Rs. " +
  Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      })
    : "-";

export const generateInvoicePDF = (invoice, res) => {
  const doc = new PDFDocument({ size: "A4", margin: 40 });
  doc.pipe(res);

  const c = invoice.companySnapshot || {};
  const cl = invoice.clientSnapshot || {};
  const left = 40;
  const right = 555;

  // Header: company
  doc.fontSize(20).font("Helvetica-Bold").text(c.companyName || "", left, 40);
  doc.fontSize(9).font("Helvetica").text(c.address || "", left, 66, { width: 300 });
  if (c.gstNumber) doc.text(`GSTIN: ${c.gstNumber}`);
  if (c.panNumber) doc.text(`PAN: ${c.panNumber}`);

  // Title and invoice info
  doc.fontSize(18).font("Helvetica-Bold").text("TAX INVOICE", 380, 40, { width: 175, align: "right" });
  doc.fontSize(9).font("Helvetica");
  doc.text(`Invoice No: ${invoice.invoiceNumber}`, 380, 66, { width: 175, align: "right" });
  doc.text(`Date: ${fmtDate(invoice.invoiceDate)}`, { width: 175, align: "right" });
  doc.text(`Due Date: ${fmtDate(invoice.dueDate)}`, { width: 175, align: "right" });

  doc.moveTo(left, 120).lineTo(right, 120).stroke();

  // Bill to
  doc.fontSize(10).font("Helvetica-Bold").text("Bill To:", left, 132);
  doc.font("Helvetica").fontSize(10).text(cl.clientName || "", left, 147);
  doc.fontSize(9).text(cl.address || "", { width: 280 });
  if (cl.state) doc.text(`State: ${cl.state}`);
  if (cl.gstNumber) doc.text(`GSTIN: ${cl.gstNumber}`);

  // Billing period
  doc.fontSize(9).font("Helvetica-Bold").text("Billing Period:", 380, 132, { width: 175, align: "right" });
  doc.font("Helvetica").text(
    `${fmtDate(invoice.periodStart)} to ${fmtDate(invoice.periodEnd)}`,
    380, 146, { width: 175, align: "right" }
  );

  // Service details table
  let y = 215;
  doc.rect(left, y, right - left, 22).fill("#eeeeee");
  doc.fillColor("#000").font("Helvetica-Bold").fontSize(9);
  doc.text("Description", left + 8, y + 7);
  doc.text("Qty", 300, y + 7, { width: 60, align: "right" });
  doc.text("Rate", 365, y + 7, { width: 80, align: "right" });
  doc.text("Amount", 450, y + 7, { width: 100, align: "right" });

  y += 30;
  doc.font("Helvetica").fontSize(9);

  if (invoice.items && invoice.items.length > 0) {
    // Custom bill: one row per service line
    for (const item of invoice.items) {
      doc.text(item.name, left + 8, y, { width: 240 });
      doc.text(String(item.quantity), 300, y, { width: 60, align: "right" });
      doc.text(money(item.rate), 365, y, { width: 80, align: "right" });
      doc.text(money(item.amount), 450, y, { width: 100, align: "right" });
      y += 20;
    }
  } else {
    // Old bill: single line from the template
    const typeLabel =
      {
        perPerson: { desc: "Manpower Service (per person)", qty: invoice.totalPersons },
        perDuty: { desc: "Service (per duty)", qty: invoice.totalDuties },
        perMonth: { desc: "Monthly Service (fixed)", qty: 1 }
      }[invoice.billingType] || { desc: "Service", qty: 1 };

    doc.text(`${typeLabel.desc} - ${invoice.periodLabel || ""}`, left + 8, y, { width: 240 });
    doc.text(String(typeLabel.qty), 300, y, { width: 60, align: "right" });
    doc.text(money(invoice.rate), 365, y, { width: 80, align: "right" });
    doc.text(money(invoice.basicAmount), 450, y, { width: 100, align: "right" });
    y += 18;
    doc.fontSize(8).fillColor("#555").text(
      `Persons deployed: ${invoice.totalPersons} | Total duties: ${invoice.totalDuties}`,
      left + 8, y
    );
    doc.fillColor("#000");
  }

  // Totals
  y += 30;
  const row = (label, value, bold = false) => {
    doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(bold ? 11 : 9);
    doc.text(label, 330, y, { width: 115, align: "right" });
    doc.text(value, 450, y, { width: 100, align: "right" });
    y += bold ? 20 : 15;
  };

  row("Basic Amount", money(invoice.basicAmount));

  if (invoice.applyExtraCharges) {
    for (const item of invoice.extraCharges?.items || []) {
      const label = item.type === "percent" ? `${item.name} (${item.value}%)` : item.name;
      row(label, money(item.amount));
    }
  }
  if (invoice.applyDiscount && invoice.discount?.amount > 0) {
    row("Discount", "- " + money(invoice.discount.amount));
  }

  row("Taxable Amount", money(invoice.taxableAmount));

  if (invoice.applyGST) {
    const half = invoice.gst.rate / 2;
    if (invoice.gst.igst > 0) {
      row(`IGST (${invoice.gst.rate}%)`, money(invoice.gst.igst));
    } else {
      row(`CGST (${half}%)`, money(invoice.gst.cgst));
      row(`SGST (${half}%)`, money(invoice.gst.sgst));
    }
  }

  doc.moveTo(330, y).lineTo(right, y).stroke();
  y += 6;
  row("Grand Total", money(invoice.grandTotal), true);

  if (invoice.paidAmount > 0) {
    row("Paid", money(invoice.paidAmount));
    row("Balance Due", money(invoice.grandTotal - invoice.paidAmount), true);
  }

  // Bank details
  const b = c.bankDetails || {};
  if (b.accountNumber) {
    y += 20;
    doc.font("Helvetica-Bold").fontSize(9).text("Bank Details", left, y);
    doc.font("Helvetica").fontSize(9);
    doc.text(`A/c Name: ${b.accountHolderName || ""}`, left, y + 14);
    doc.text(`Bank: ${b.bankName || ""}, ${b.branchName || ""}`);
    doc.text(`A/c No: ${b.accountNumber}`);
    doc.text(`IFSC: ${b.ifscCode || ""}`);
  }

  if (invoice.remarks) {
    doc.font("Helvetica-Oblique").fontSize(8).text(`Note: ${invoice.remarks}`, left, 760, {
      width: right - left
    });
  }

  doc.end();
};