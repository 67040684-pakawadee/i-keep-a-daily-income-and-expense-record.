import { DEFAULT_CATEGORIES, createStarterTransactions } from '../data/defaults';
import { AppDataState, Category, PAYMENT_METHOD_LABELS, PaymentMethod, Transaction } from '../types';
import { isValidISODate } from './money';

const STORAGE_KEY = 'tangchan_ledger_v1';
const CURRENT_VERSION = 1;

function isValidCategory(value: unknown): value is Category {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;
  return (
    typeof c.id === 'string' &&
    c.id.length > 0 &&
    typeof c.name === 'string' &&
    c.name.trim().length > 0 &&
    (c.type === 'income' || c.type === 'expense') &&
    typeof c.color === 'string' &&
    c.color.length > 0
  );
}

function isValidPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'cash' || value === 'transfer' || value === 'card';
}

function isValidTransaction(value: unknown): value is Transaction {
  if (!value || typeof value !== 'object') return false;
  const t = value as Record<string, unknown>;
  return (
    typeof t.id === 'string' &&
    t.id.length > 0 &&
    (t.type === 'income' || t.type === 'expense') &&
    typeof t.amountSatang === 'number' &&
    Number.isSafeInteger(t.amountSatang) &&
    t.amountSatang > 0 &&
    typeof t.categoryId === 'string' &&
    t.categoryId.length > 0 &&
    typeof t.title === 'string' &&
    t.title.trim().length > 0 &&
    typeof t.date === 'string' &&
    isValidISODate(t.date) &&
    isValidPaymentMethod(t.paymentMethod) &&
    typeof t.createdAt === 'string' &&
    typeof t.updatedAt === 'string'
  );
}

export function loadAppData(): AppDataState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const starter: AppDataState = {
        version: CURRENT_VERSION,
        categories: DEFAULT_CATEGORIES,
        transactions: createStarterTransactions(),
        isSampleData: true,
      };
      saveAppData(starter);
      return starter;
    }
    const parsed = JSON.parse(raw) as Partial<AppDataState>;
    const categories =
      Array.isArray(parsed.categories) && parsed.categories.every(isValidCategory)
        ? parsed.categories
        : DEFAULT_CATEGORIES;
    const transactions =
      Array.isArray(parsed.transactions) && parsed.transactions.every(isValidTransaction)
        ? parsed.transactions
        : [];

    return {
      version: CURRENT_VERSION,
      categories: categories.length > 0 ? categories : DEFAULT_CATEGORIES,
      transactions,
      isSampleData: Boolean(parsed.isSampleData),
    };
  } catch {
    return {
      version: CURRENT_VERSION,
      categories: DEFAULT_CATEGORIES,
      transactions: [],
      isSampleData: false,
    };
  }
}

export function saveAppData(state: AppDataState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function exportAsJSON(state: AppDataState): void {
  const payload = JSON.stringify(
    {
      app: 'tangchan',
      exportedAt: new Date().toISOString(),
      version: CURRENT_VERSION,
      categories: state.categories,
      transactions: state.transactions,
    },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tangchan-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAsCSV(transactions: Transaction[], categories: Category[]): void {
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const headers = ['วันที่', 'ประเภท', 'หมวดหมู่', 'รายการ', 'จำนวนเงิน (บาท)', 'ช่องทางชำระ', 'หมายเหตุ'];

  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => [
      tx.date,
      tx.type === 'income' ? 'รายรับ' : 'รายจ่าย',
      categoryMap.get(tx.categoryId) || tx.categoryId,
      tx.title,
      (tx.amountSatang / 100).toFixed(2),
      PAYMENT_METHOD_LABELS[tx.paymentMethod] || tx.paymentMethod,
      tx.note || '',
    ]);

  // Prepend UTF-8 BOM so Excel displays Thai characters cleanly
  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tangchan-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedJSON(
  rawText: string
): { data: { categories: Category[]; transactions: Transaction[] } | null; error: string | null } {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { data: null, error: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง' };
    }
    const categories = parsed.categories;
    const transactions = parsed.transactions;

    if (!Array.isArray(categories) || !categories.every(isValidCategory)) {
      return { data: null, error: 'ข้อมูลหมวดหมู่ในไฟล์ไม่ครบถ้วนหรือไม่ถูกต้อง' };
    }
    if (!Array.isArray(transactions) || !transactions.every(isValidTransaction)) {
      return { data: null, error: 'ข้อมูลรายการรายรับรายจ่ายในไฟล์ไม่ถูกต้อง' };
    }

    const catIds = new Set(categories.map((c) => c.id));
    const catTypes = new Map(categories.map((c) => [c.id, c.type]));
    for (const tx of transactions) {
      if (!catIds.has(tx.categoryId)) {
        return { data: null, error: `พบรายการ "${tx.title}" ที่อ้างอิงหมวดหมู่ซึ่งไม่มีอยู่ในไฟล์` };
      }
      if (catTypes.get(tx.categoryId) !== tx.type) {
        return { data: null, error: `พบรายการ "${tx.title}" ที่ประเภทไม่ตรงกับหมวดหมู่` };
      }
    }

    return {
      data: {
        categories: categories as Category[],
        transactions: transactions as Transaction[],
      },
      error: null,
    };
  } catch {
    return { data: null, error: 'ไม่สามารถอ่านไฟล์ได้ กรุณาตรวจสอบว่าเป็นไฟล์สำรอง JSON ที่ถูกต้อง' };
  }
}

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
