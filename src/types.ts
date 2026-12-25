export type TransactionType = 'income' | 'expense';

export type PaymentMethod = 'cash' | 'transfer' | 'card';

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color: string;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Stored as exact integer satang (1 THB = 100 satang) to prevent floating-point errors */
  amountSatang: number;
  categoryId: string;
  title: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  note?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface AppDataState {
  version: number;
  categories: Category[];
  transactions: Transaction[];
  isSampleData: boolean;
}

export interface CategorySummary {
  category: Category;
  totalSatang: number;
  count: number;
  percentage: number; // 0-100 within its type
  averageSatang: number;
  transactions: Transaction[];
}

export interface LedgerSummary {
  totalIncomeSatang: number;
  totalExpenseSatang: number;
  netBalanceSatang: number;
  incomeCount: number;
  expenseCount: number;
  totalCount: number;
  incomeByCategory: CategorySummary[];
  expenseByCategory: CategorySummary[];
  savingsRate: number | null; // null when income is 0
}

export interface AuditCheckItem {
  id: string;
  label: string;
  detail: string;
  passed: boolean;
}

export interface DuplicateGroup {
  key: string;
  transactions: Transaction[];
}

export interface DataAuditReport {
  allPassed: boolean;
  checks: AuditCheckItem[];
  invalidRecords: { transaction: Transaction; reason: string }[];
  duplicateGroups: DuplicateGroup[];
  incomeSumFromCategoriesSatang: number;
  expenseSumFromCategoriesSatang: number;
  totalIncomeSatang: number;
  totalExpenseSatang: number;
  netBalanceSatang: number;
  reconciledDifferenceSatang: number;
  largestIncome: Transaction | null;
  largestExpense: Transaction | null;
  dateRange: { earliest: string; latest: string } | null;
}

export type ActiveTab = 'overview' | 'categories' | 'transactions' | 'verify';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'เงินสด',
  transfer: 'โอน / PromptPay',
  card: 'บัตร',
};

export const TYPE_LABELS: Record<TransactionType, string> = {
  income: 'รายรับ',
  expense: 'รายจ่าย',
};

export const COLOR_PALETTE_INCOME = [
  '#0F766E', // deep teal
  '#047857', // emerald
  '#0369A1', // ocean blue
  '#4338CA', // indigo
  '#15803D', // forest green
  '#0E7490', // cyan-slate
];

export const COLOR_PALETTE_EXPENSE = [
  '#BE123C', // crimson rose
  '#C2410C', // burnt orange
  '#B45309', // amber
  '#475569', // slate
  '#6D28D9', // deep violet
  '#9D174D', // berry
  '#334155', // dark slate
  '#A16207', // olive gold
];
