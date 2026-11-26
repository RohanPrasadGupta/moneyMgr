import dayjs from "dayjs";

/**
 * The Excel backup that MoneyMgr v2 restores from (v2: Import → "Restore from old app").
 * Sheet names and column headers are the contract with v2 — change them only together with v2's reader
 * (mgr_frontEnd/lib/restore.ts). Dates are written as text in this browser's local time
 * ("YYYY-MM-DD HH:mm:ss" / "YYYY-MM-DD") so they read back exactly, whatever Excel's locale.
 * ID columns are the old database ids: they let v2 skip rows it already imported.
 */
export const SHEETS = {
  transactions: { name: "Transactions", columns: ["Date", "Account", "Category", "Note", "Currency", "Amount", "Income/Expense"] },
  notes: { name: "Notes", columns: ["Date", "Title", "Content"] },
  categories: { name: "Categories", columns: ["Name", "Type", "Currency"] },
  currencies: { name: "Currencies", columns: ["Code", "Name", "Symbol", "Default"] },
  "stock-transactions": { name: "Stock trades", columns: ["ID", "Date", "Symbol", "Name", "Type", "Price", "Quantity", "Total", "Currency", "Use for avg price"] },
  "stock-capital": { name: "Stock capital", columns: ["ID", "Date", "Type", "Amount", "Currency"] },
  "coin-capital": { name: "Coin capital", columns: ["ID", "Date", "Type", "Amount", "Charge", "Total", "Currency"] },
  "sip-capital": { name: "SIP capital", columns: ["ID", "Date", "Name", "Amount", "Currency"] },
  "ssf-capital": { name: "SSF capital", columns: ["ID", "Date added", "Paid date", "Amount", "Months paid", "Total", "Currency", "Notes"] },
};

const when = (d) => (d ? dayjs(d).format("YYYY-MM-DD HH:mm:ss") : "");
const day = (d) => (d ? dayjs(d).format("YYYY-MM-DD") : "");
const num = (n) => (typeof n === "number" && Number.isFinite(n) ? n : "");
const txt = (s) => (s === undefined || s === null ? "" : String(s));

const ROWS = {
  transactions: (t) => [when(t.date), txt(t.account), txt(t.category), txt(t.note), txt(t.currency), num(t.amount), txt(t.type)],
  notes: (n) => [when(n.date), txt(n.title), txt(n.content)],
  categories: (c) => [txt(c.name), txt(c.categoryType), txt(c.currency)],
  currencies: (c) => [txt(c.code), txt(c.name), txt(c.symbol), c.isDefault ? "TRUE" : "FALSE"],
  "stock-transactions": (s) => [txt(s._id), day(s.investedDate), txt(s.stockSymbol), txt(s.stockName), txt(s.type), num(s.price), num(s.quantity), num(s.totalAmount), txt(s.currency), s.useForAvgPrice ? "TRUE" : "FALSE"],
  "stock-capital": (c) => [txt(c._id), day(c.date), txt(c.type), num(c.amount), txt(c.currency)],
  "coin-capital": (c) => [txt(c._id), day(c.date), txt(c.type), num(c.amount), num(c.transactionCharge), num(c.totalAmount), txt(c.currency)],
  "sip-capital": (c) => [txt(c._id), day(c.date), txt(c.name), num(c.amount), txt(c.currency)],
  "ssf-capital": (c) => [txt(c._id), day(c.dateAdded), day(c.paidDate), num(c.amount), num(c.monthsPaid), num(c.totalAmount), txt(c.currency), txt(c.notes)],
};

async function getJson(url, what) {
  let res;
  try {
    res = await fetch(url, { cache: "no-store" });
  } catch {
    throw new Error(`Couldn't reach the ${what} server (${url}). Is it running?`);
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.data) throw new Error(`The ${what} server answered ${res.status}: ${body?.message || body?.errMsg || "no data"}`);
  return body.data;
}

/** Every record from both backends: { transactions, notes, "stock-transactions", … } (arrays of stored documents). */
export async function fetchAllRecords({ moneyUrl, stockApiUrl }) {
  if (!moneyUrl) throw new Error("NEXT_PUBLIC_API_URL is not set");
  if (!stockApiUrl) throw new Error("NEXT_PUBLIC_API_URL_STOCK_CAPITAL is not set");
  const [money, stocks] = await Promise.all([
    getJson(`${moneyUrl.replace(/\/$/, "")}/api/export`, "money manager"),
    getJson(`${stockApiUrl.replace(/\/$/, "")}/export`, "stock analysis"),
  ]);
  const all = { ...stocks, ...money };
  return Object.fromEntries(Object.keys(SHEETS).map((k) => [k, Array.isArray(all[k]) ? all[k] : []]));
}

/** One sheet per kind of record, always present (empty sheets keep just their header row). */
export function buildWorkbook(XLSX, records) {
  const wb = XLSX.utils.book_new();
  for (const [key, sheet] of Object.entries(SHEETS)) {
    const rows = records[key].map(ROWS[key]);
    const ws = XLSX.utils.aoa_to_sheet([sheet.columns, ...rows]);
    ws["!cols"] = sheet.columns.map((c) => ({ wch: Math.max(12, c.length + 2) }));
    XLSX.utils.book_append_sheet(wb, ws, sheet.name);
  }
  return wb;
}

export const recordCounts = (records) => ({
  transactions: records.transactions.length,
  notes: records.notes.length,
  categories: records.categories.length,
  currencies: records.currencies.length,
  investments: ["stock-transactions", "stock-capital", "coin-capital", "sip-capital", "ssf-capital"].reduce((n, k) => n + records[k].length, 0),
});
