// utils/billingCalculator.js

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export const calculateBilling = ({
  template,        // Template document (old flow) or an object with extra/discount/gstRate (custom flow)
  items,           // Custom service lines: [{ name, type, quantity, rate }]
  totalPersons = 0,
  totalDuties = 0,
  client,          // { state }
  company,         // { state }
  applyExtraCharges = false,
  applyDiscount = false,
  applyGST = false
}) => {
  let rate = 0;
  let basicAmount = 0;
  let billingType = "custom";
  const lineItems = [];

  // Step 1: Basic amount
  if (Array.isArray(items) && items.length > 0) {
    // Custom flow: sum of all service lines
    for (const it of items) {
      const quantity = it.type === "perMonth" || it.type === "fixed" ? Number(it.quantity ?? 1) : Number(it.quantity || 0);
      const lineRate = Number(it.rate || 0);
      const amount = round2(quantity * lineRate);

      lineItems.push({
        name: it.name,
        type: it.type || "fixed",
        quantity,
        rate: lineRate,
        amount
      });
      basicAmount += amount;
    }
  } else {
    // Old flow: single rate from the template
    billingType = template.billingType;
    switch (billingType) {
      case "perPerson":
        rate = template.rates.perPersonRate;
        basicAmount = totalPersons * rate;
        break;
      case "perDuty":
        rate = template.rates.perDutyRate;
        basicAmount = totalDuties * rate;
        break;
      case "perMonth":
        rate = template.rates.perMonthRate;
        basicAmount = rate;
        break;
      default:
        throw new Error("Invalid billing type");
    }
  }
  basicAmount = round2(basicAmount);

  // Step 2: Extra charges
  const extraItems = [];
  let extraTotal = 0;

  if (applyExtraCharges && template?.extraCharges?.length) {
    for (const item of template.extraCharges) {
      const amount =
        item.type === "percent"
          ? round2((basicAmount * item.value) / 100)
          : round2(item.value);

      extraItems.push({
        name: item.name,
        type: item.type,
        value: item.value,
        amount
      });
      extraTotal += amount;
    }
  }
  extraTotal = round2(extraTotal);

  // Step 3: Discount (on basic + extra)
  const subtotal = round2(basicAmount + extraTotal);
  let discount = { type: "fixed", value: 0, amount: 0 };

  if (applyDiscount && template?.discount?.value > 0) {
    const amount =
      template.discount.type === "percent"
        ? round2((subtotal * template.discount.value) / 100)
        : round2(template.discount.value);

    discount = {
      type: template.discount.type,
      value: template.discount.value,
      amount: Math.min(amount, subtotal)
    };
  }

  // Step 4: Taxable amount
  const taxableAmount = round2(subtotal - discount.amount);

  // Step 5: GST (same state = CGST + SGST, different = IGST)
  const gst = { rate: 0, cgst: 0, sgst: 0, igst: 0, total: 0 };

  if (applyGST) {
    gst.rate = Number(template?.gstRate ?? 18);
    gst.total = round2((taxableAmount * gst.rate) / 100);

    const sameState =
      client.state?.trim().toLowerCase() === company.state?.trim().toLowerCase();

    if (sameState) {
      gst.cgst = round2(gst.total / 2);
      gst.sgst = round2(gst.total - gst.cgst);
    } else {
      gst.igst = gst.total;
    }
  }

  // Step 6: Grand total
  const grandTotal = round2(taxableAmount + gst.total);

  return {
    billingType,
    items: lineItems,
    totalPersons,
    totalDuties,
    rate,
    basicAmount,
    applyExtraCharges,
    applyDiscount,
    applyGST,
    extraCharges: { items: extraItems, total: extraTotal },
    discount,
    taxableAmount,
    gst,
    grandTotal
  };
};