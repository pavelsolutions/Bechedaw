export type ReceiptPdfData = {
  receiptNumber: string;
  orderId: string;
  issuedAt: Date;
  paidAt?: Date | null;
  buyerName?: string | null;
  buyerEmail?: string | null;
  recipientName?: string | null;
  recipientPhone?: string | null;
  shippingAddress?: string | null;
  listingTitle?: string | null;
  sellerName?: string | null;
  sellerEmail?: string | null;
  amount: number;
  currency?: string | null;
  paymentStatus?: string | null;
  orderStatus?: string | null;
  paymentMethod?: string | null;
  transactionId?: string | null;
};

export const buildReceiptNumber = (orderId: string): string =>
  `BC-${orderId.slice(-8).toUpperCase()}`;

const toAscii = (value: unknown): string =>
  String(value ?? "")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E]/g, "?");

const escapePdfString = (value: unknown): string =>
  toAscii(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");

const formatMoney = (amount: number, currency?: string | null): string => {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const label = toAscii(currency || "BDT").toUpperCase() || "BDT";
  return `${label} ${safeAmount.toLocaleString("en-US")}`;
};

const formatDateTime = (value?: Date | null): string => {
  if (!value) return "Not available";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return `${date.toISOString().slice(0, 19).replace("T", " ")} UTC`;
};

const wrapText = (value: unknown, maxChars = 78): string[] => {
  const text = toAscii(value).trim() || "-";
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  const pushWord = (word: string) => {
    let remaining = word;
    while (remaining.length > maxChars) {
      if (current) {
        lines.push(current);
        current = "";
      }
      lines.push(remaining.slice(0, maxChars));
      remaining = remaining.slice(maxChars);
    }
    if (!remaining) return;
    if (!current) {
      current = remaining;
    } else if (current.length + 1 + remaining.length <= maxChars) {
      current += ` ${remaining}`;
    } else {
      lines.push(current);
      current = remaining;
    }
  };

  for (const word of words) pushWord(word);
  if (current) lines.push(current);
  return lines.length ? lines : ["-"];
};

const titleCase = (value?: string | null): string => {
  const text = toAscii(value).trim();
  if (!text) return "-";
  return text.charAt(0).toUpperCase() + text.slice(1);
};

export const buildReceiptPdf = (data: ReceiptPdfData): Buffer => {
  const commands: string[] = [];
  const pageWidth = 595;
  const margin = 44;
  const right = pageWidth - margin;
  let y = 724;

  const addText = (
    x: number,
    yPosition: number,
    text: string,
    font: "F1" | "F2",
    size: number,
    color: string,
  ) => {
    commands.push(`${color} rg`);
    commands.push(
      `BT /${font} ${size} Tf ${x} ${yPosition} Td (${escapePdfString(text)}) Tj ET`,
    );
  };

  const addRule = (yPosition: number) => {
    commands.push(
      `0.82 0.86 0.84 RG 0.8 w ${margin} ${yPosition} m ${right} ${yPosition} l S`,
    );
  };

  const addSectionTitle = (title: string) => {
    addText(margin, y, title.toUpperCase(), "F2", 10, "0.08 0.30 0.23");
    y -= 18;
  };

  const addRow = (label: string, value: string) => {
    addText(margin, y, label, "F1", 10, "0.35 0.42 0.39");
    addText(margin + 150, y, value, "F1", 10, "0.08 0.10 0.09");
    y -= 18;
  };

  const addWrappedRow = (label: string, value: unknown, maxChars = 58) => {
    const wrapped = wrapText(value, maxChars);
    addText(margin, y, label, "F1", 10, "0.35 0.42 0.39");
    wrapped.forEach((line, index) => {
      addText(
        margin + 150,
        y - index * 14,
        line,
        "F1",
        10,
        "0.08 0.10 0.09",
      );
    });
    y -= Math.max(18, wrapped.length * 14 + 4);
  };

  // Header banner.
  commands.push("0.08 0.30 0.23 rg");
  commands.push(`0 762 ${pageWidth} 80 re f`);
  addText(margin, 808, "BECHEDAW", "F2", 24, "1 1 1");
  addText(margin, 788, "Marketplace payment receipt", "F1", 11, "0.85 0.92 0.88");
  addText(390, 808, "PAYMENT RECEIPT", "F2", 12, "1 1 1");
  addText(390, 790, data.receiptNumber, "F1", 10, "0.85 0.92 0.88");

  addText(margin, y, "Receipt number", "F2", 10, "0.35 0.42 0.39");
  addText(margin, y - 16, data.receiptNumber, "F1", 11, "0.08 0.10 0.09");
  addText(320, y, "Issued", "F2", 10, "0.35 0.42 0.39");
  addText(320, y - 16, formatDateTime(data.issuedAt), "F1", 11, "0.08 0.10 0.09");
  y -= 48;
  addRule(y);
  y -= 28;

  addSectionTitle("Payment summary");
  addRow("Amount paid", formatMoney(data.amount, data.currency));
  addRow("Payment status", titleCase(data.paymentStatus));
  addRow("Paid on", formatDateTime(data.paidAt));
  addRow("Payment method", titleCase(data.paymentMethod));
  addRow("Order status", titleCase(data.orderStatus));
  addWrappedRow("Order ID", data.orderId);
  addWrappedRow("Transaction ID", data.transactionId || "Not available");
  y -= 10;
  addRule(y);
  y -= 26;

  addSectionTitle("Item");
  addWrappedRow("Listing", data.listingTitle || "Listing");
  addRow("Seller", data.sellerName || "Seller");
  if (data.sellerEmail) addRow("Seller email", data.sellerEmail);
  y -= 10;
  addRule(y);
  y -= 26;

  addSectionTitle("Delivery");
  addRow("Recipient", data.recipientName || "Not provided");
  addRow("Phone", data.recipientPhone || "Not provided");
  addWrappedRow("Shipping address", data.shippingAddress || "Not provided");
  y -= 10;
  addRule(y);
  y -= 26;

  addSectionTitle("Buyer");
  addRow("Name", data.buyerName || "Customer");
  if (data.buyerEmail) addRow("Email", data.buyerEmail);

  addRule(96);
  addText(margin, 76, "Thank you for shopping with Bechedaw.", "F2", 11, "0.08 0.30 0.23");
  addText(
    margin,
    60,
    "This receipt was generated electronically and is valid without a signature.",
    "F1",
    9,
    "0.42 0.47 0.45",
  );

  const content = commands.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];

  objects.forEach((body, index) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "latin1");
};
