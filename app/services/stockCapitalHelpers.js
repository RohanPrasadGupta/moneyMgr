/** @typedef {"BUY" | "SELL"} StockCapitalType */

/** @param {string | undefined | null} type */
export const normalizeStockCapitalType = (type) => (type === "SELL" ? "SELL" : "BUY");

/** @param {{ amount?: number; type?: string }} record */
export const signedStockCapitalAmount = (record) => {
  const amount = Number(record?.amount || 0);
  return normalizeStockCapitalType(record?.type) === "SELL" ? -amount : amount;
};
