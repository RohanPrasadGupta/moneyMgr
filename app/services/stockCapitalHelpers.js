/** @typedef {"BUY" | "SELL"} CapitalTransactionType */

/** @param {string | undefined | null} type */
export const normalizeStockCapitalType = (type) => (type === "SELL" ? "SELL" : "BUY");

/** @param {string | undefined | null} type */
export const normalizeCapitalType = normalizeStockCapitalType;

/** @param {{ amount?: number; type?: string }} record */
export const signedStockCapitalAmount = (record) => {
  const amount = Number(record?.amount || 0);
  return normalizeCapitalType(record?.type) === "SELL" ? -amount : amount;
};

/** @param {{ amount?: number; type?: string }} record */
export const signedCoinAmount = (record) => {
  const amount = Number(record?.amount || 0);
  return normalizeCapitalType(record?.type) === "SELL" ? -amount : amount;
};

/** @param {{ totalAmount?: number; type?: string }} record */
export const signedCoinGrandTotal = (record) => {
  const total = Number(record?.totalAmount || 0);
  return normalizeCapitalType(record?.type) === "SELL" ? -total : total;
};
