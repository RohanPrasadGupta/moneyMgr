export interface Transaction {
  _id: string;
  date: string;
  account: "Cash" | "Online";
  category: string;
  note: string;
  currency: string;
  type: "Income" | "Expense";
  amount: number;
}

export interface Category {
  _id: string;
  name: string;
  categoryType: "Income" | "Expense";
  currency: string;
}

export interface SipInvestment {
  _id: string;
  name: string;
  date: string;
  amount: number;
  currency: string;
}

export interface SsfCapitalRecord {
  _id: string;
  amount: number;
  monthsPaid: number;
  totalAmount: number;
  dateAdded: string;
  paidDate: string;
  currency: string;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SsfCapitalSummary {
  totalAmount: number;
  totalMonthsPaid: number;
  recordCount: number;
  firstPaidDate?: string;
  lastPaidDate?: string;
  averageAmount: number;
  records: SsfCapitalRecord[];
}

export type StockCapitalType = "BUY" | "SELL";

export interface StockInvestment {
  _id: string;
  date: string;
  amount: number;
  type: StockCapitalType;
  currency: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StockCapitalSummary {
  totalCapital: number;
  totalBuyAmount: number;
  totalSellAmount: number;
  recordCount: number;
  firstInvestmentDate?: string;
  lastInvestmentDate?: string;
  averageInvestment: number;
}

export interface CoinInvestment {
  _id: string;
  date: string;
  amount: number;
  transactionCharge: number;
  totalAmount: number;
  type: StockCapitalType;
  currency: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CoinCapitalSummary {
  totalAmount: number;
  totalTransactionCharge: number;
  grandTotal: number;
  totalBuyAmount: number;
  totalSellAmount: number;
  totalBuyGrand: number;
  totalSellGrand: number;
  recordCount: number;
  firstInvestmentDate?: string;
  lastInvestmentDate?: string;
  averageAmount?: number;
  averageTransactionCharge?: number;
}

export interface Note {
  _id: string;
  title: string;
  content: string;
  date: string;
  __v?: number;
}

export interface Currency {
  _id: string;
  code: string;
  name: string;
  symbol: string;
  isDefault: boolean;
}

export interface MonthlySummary {
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
}

export interface SipCalculatorResult {
  totalInvested: number;
  estimatedReturns: number;
  maturityValue: number;
  yearlyBreakdown: Array<{
    year: number;
    invested: number;
    returns: number;
    total: number;
  }>;
}
