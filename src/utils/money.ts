import {
  AuditCheckItem,
  Category,
  CategorySummary,
  DataAuditReport,
  DuplicateGroup,
  LedgerSummary,
  Transaction,
  TransactionType,
} from '../types';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export function formatMonthLabel(monthKey: string): string {
  if (monthKey === 'all') return 'ทุกเดือน';
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) + 543; // Buddhist Era
  const mIndex = Number(mStr) - 1;
  if (Number.isNaN(y) || mIndex < 0 || mIndex > 11) return monthKey;
  return `${THAI_MONTHS[mIndex]} ${y}`;
}

export function formatDateThai(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const y = Number(parts[0]) + 543;
  const mIndex = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  if (Number.isNaN(y) || Number.isNaN(d) || mIndex < 0 || mIndex > 11) return isoDate;
  return `${d} ${THAI_MONTHS_SHORT[mIndex]} ${String(y).slice(-2)}`;
}

export function formatDateHeading(isoDate: string): string {
  const today = getTodayISO();
  if (isoDate === today) return `วันนี้ · ${formatDateThai(isoDate)}`;

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
    yesterday.getDate()
  ).padStart(2, '0')}`;
  if (isoDate === yKey) return `เมื่อวาน · ${formatDateThai(isoDate)}`;

  return formatDateThai(isoDate);
}

/**
 * Parses a THB string input strictly into integer satang.
 * Rejects invalid formats, negative numbers, zero, > 2 decimals, or > 999,999,999 THB.
 */
export function parseAmountToSatang(raw: string): { satang: number | null; error: string | null } {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) {
    return { satang: null, error: 'กรุณากรอกจำนวนเงิน' };
  }
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return {
      satang: null,
      error: 'กรุณากรอกตัวเลขที่มากกว่า 0 (ทศนิยมได้ไม่เกิน 2 ตำแหน่ง)',
    };
  }
  const [bahtPart, satangPart = ''] = cleaned.split('.');
  const baht = Number(bahtPart);
  const satangStr = (satangPart + '00').slice(0, 2);
  const satang = Number(satangStr);
  const totalSatang = baht * 100 + satang;

  if (!Number.isSafeInteger(totalSatang) || totalSatang <= 0) {
    return { satang: null, error: 'จำนวนเงินต้องมากกว่า 0 บาท' };
  }
  if (baht > 999999999) {
    return { satang: null, error: 'จำนวนเงินสูงเกินขีดจำกัด (ไม่เกิน 999,999,999 บาท)' };
  }
  return { satang: totalSatang, error: null };
}

export function formatBaht(
  satang: number,
  options?: { showSign?: boolean; showCurrency?: boolean; forceDecimals?: boolean }
): string {
  const { showSign = false, showCurrency = true, forceDecimals = false } = options || {};
  const isNegative = satang < 0;
  const absSatang = Math.abs(satang);
  const hasDecimals = forceDecimals || absSatang % 100 !== 0;
  const bahtValue = absSatang / 100;

  const formattedNumber = bahtValue.toLocaleString('th-TH', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });

  const prefix = showSign ? (isNegative ? '−' : satang > 0 ? '+' : '') : isNegative ? '−' : '';
  const currency = showCurrency ? '฿' : '';
  return `${prefix}${currency}${formattedNumber}`;
}

export function formatSignedTypeBaht(type: TransactionType, satang: number): string {
  const sign = type === 'income' ? '+' : '−';
  return `${sign}${formatBaht(Math.abs(satang), { showCurrency: true })}`;
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function computeLedgerSummary(
  transactions: Transaction[],
  categories: Category[]
): LedgerSummary {
  const categoryMap = new Map<string, Category>();
  for (const cat of categories) {
    categoryMap.set(cat.id, cat);
  }

  let totalIncomeSatang = 0;
  let totalExpenseSatang = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  const incomeBuckets = new Map<string, Transaction[]>();
  const expenseBuckets = new Map<string, Transaction[]>();

  for (const tx of transactions) {
    if (tx.type === 'income') {
      totalIncomeSatang += tx.amountSatang;
      incomeCount += 1;
      const list = incomeBuckets.get(tx.categoryId) || [];
      list.push(tx);
      incomeBuckets.set(tx.categoryId, list);
    } else {
      totalExpenseSatang += tx.amountSatang;
      expenseCount += 1;
      const list = expenseBuckets.get(tx.categoryId) || [];
      list.push(tx);
      expenseBuckets.set(tx.categoryId, list);
    }
  }

  const buildCategorySummaries = (
    buckets: Map<string, Transaction[]>,
    type: TransactionType,
    typeTotalSatang: number
  ): CategorySummary[] => {
    const result: CategorySummary[] = [];

    for (const [categoryId, txList] of buckets.entries()) {
      const cat =
        categoryMap.get(categoryId) || {
          id: categoryId,
          name: type === 'income' ? 'หมวดหมู่รายรับเดิม' : 'หมวดหมู่รายจ่ายเดิม',
          type,
          color: '#64748B',
        };
      const totalSatang = txList.reduce((acc, item) => acc + item.amountSatang, 0);
      const count = txList.length;
      const percentage = typeTotalSatang > 0 ? (totalSatang / typeTotalSatang) * 100 : 0;
      const averageSatang = count > 0 ? Math.round(totalSatang / count) : 0;
      const sortedTx = [...txList].sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      });

      result.push({
        category: cat,
        totalSatang,
        count,
        percentage,
        averageSatang,
        transactions: sortedTx,
      });
    }

    return result.sort((a, b) => b.totalSatang - a.totalSatang);
  };

  const incomeByCategory = buildCategorySummaries(incomeBuckets, 'income', totalIncomeSatang);
  const expenseByCategory = buildCategorySummaries(expenseBuckets, 'expense', totalExpenseSatang);
  const netBalanceSatang = totalIncomeSatang - totalExpenseSatang;
  const savingsRate =
    totalIncomeSatang > 0 ? (netBalanceSatang / totalIncomeSatang) * 100 : null;

  return {
    totalIncomeSatang,
    totalExpenseSatang,
    netBalanceSatang,
    incomeCount,
    expenseCount,
    totalCount: transactions.length,
    incomeByCategory,
    expenseByCategory,
    savingsRate,
  };
}

export function runDataAudit(transactions: Transaction[], categories: Category[]): DataAuditReport {
  const categoryMap = new Map<string, Category>();
  for (const cat of categories) {
    categoryMap.set(cat.id, cat);
  }

  const invalidRecords: { transaction: Transaction; reason: string }[] = [];
  const dupBuckets = new Map<string, Transaction[]>();

  let largestIncome: Transaction | null = null;
  let largestExpense: Transaction | null = null;
  let earliestDate: string | null = null;
  let latestDate: string | null = null;

  for (const tx of transactions) {
    const reasons: string[] = [];
    if (tx.type !== 'income' && tx.type !== 'expense') {
      reasons.push('ประเภทไม่ถูกต้อง');
    }
    if (!Number.isSafeInteger(tx.amountSatang) || tx.amountSatang <= 0) {
      reasons.push('จำนวนเงินต้องเป็นตัวเลขมากกว่า 0');
    }
    if (!tx.title || tx.title.trim().length === 0) {
      reasons.push('ไม่มีชื่อรายการ');
    }
    if (!isValidISODate(tx.date)) {
      reasons.push('วันที่ไม่ถูกต้อง');
    }
    const cat = categoryMap.get(tx.categoryId);
    if (!cat) {
      reasons.push('ไม่พบหมวดหมู่ที่อ้างอิง');
    } else if (cat.type !== tx.type) {
      reasons.push('หมวดหมู่ไม่ตรงกับประเภทรายรับ/รายจ่าย');
    }

    if (reasons.length > 0) {
      invalidRecords.push({ transaction: tx, reason: reasons.join(', ') });
    }

    // Duplicate detection key: same date, type, amount, category, and normalized title
    const dupKey = `${tx.date}|${tx.type}|${tx.amountSatang}|${tx.categoryId}|${tx.title
      .trim()
      .toLowerCase()}`;
    const bucket = dupBuckets.get(dupKey) || [];
    bucket.push(tx);
    dupBuckets.set(dupKey, bucket);

    if (tx.type === 'income') {
      if (!largestIncome || tx.amountSatang > largestIncome.amountSatang) largestIncome = tx;
    } else {
      if (!largestExpense || tx.amountSatang > largestExpense.amountSatang) largestExpense = tx;
    }

    if (isValidISODate(tx.date)) {
      if (!earliestDate || tx.date < earliestDate) earliestDate = tx.date;
      if (!latestDate || tx.date > latestDate) latestDate = tx.date;
    }
  }

  const duplicateGroups: DuplicateGroup[] = [];
  for (const [key, group] of dupBuckets.entries()) {
    if (group.length > 1) {
      duplicateGroups.push({ key, transactions: group });
    }
  }

  const summary = computeLedgerSummary(transactions, categories);
  const incomeSumFromCategoriesSatang = summary.incomeByCategory.reduce(
    (sum, item) => sum + item.totalSatang,
    0
  );
  const expenseSumFromCategoriesSatang = summary.expenseByCategory.reduce(
    (sum, item) => sum + item.totalSatang,
    0
  );

  const incomeReconciled = incomeSumFromCategoriesSatang === summary.totalIncomeSatang;
  const expenseReconciled = expenseSumFromCategoriesSatang === summary.totalExpenseSatang;
  const netReconciled =
    summary.totalIncomeSatang - summary.totalExpenseSatang === summary.netBalanceSatang;
  const reconciledDifferenceSatang =
    incomeSumFromCategoriesSatang - expenseSumFromCategoriesSatang - summary.netBalanceSatang;

  const checks: AuditCheckItem[] = [
    {
      id: 'income-sum',
      label: 'ผลรวมรายรับทุกหมวดหมู่ตรงกับรายรับรวม',
      detail: `${formatBaht(incomeSumFromCategoriesSatang)} = ${formatBaht(summary.totalIncomeSatang)}`,
      passed: incomeReconciled,
    },
    {
      id: 'expense-sum',
      label: 'ผลรวมรายจ่ายทุกหมวดหมู่ตรงกับรายจ่ายรวม',
      detail: `${formatBaht(expenseSumFromCategoriesSatang)} = ${formatBaht(summary.totalExpenseSatang)}`,
      passed: expenseReconciled,
    },
    {
      id: 'net-equation',
      label: 'สมการสมดุล (รายรับ − รายจ่าย = คงเหลือสุทธิ)',
      detail: `${formatBaht(summary.totalIncomeSatang)} − ${formatBaht(
        summary.totalExpenseSatang
      )} = ${formatBaht(summary.netBalanceSatang, { showSign: summary.netBalanceSatang < 0 })}`,
      passed: netReconciled && reconciledDifferenceSatang === 0,
    },
    {
      id: 'schema-integrity',
      label: 'ทุกรายการมีประเภท จำนวนเงิน วันที่ และหมวดหมู่ถูกต้อง',
      detail:
        invalidRecords.length === 0
          ? `ตรวจสอบแล้ว ${transactions.length} รายการ ไม่พบข้อผิดพลาด`
          : `พบ ${invalidRecords.length} รายการที่ต้องแก้ไข`,
      passed: invalidRecords.length === 0,
    },
    {
      id: 'duplicate-check',
      label: 'ไม่มีรายการซ้ำซ้อนที่อาจกรอกเกิน',
      detail:
        duplicateGroups.length === 0
          ? 'ไม่พบรายการที่ชื่อ ยอดเงิน หมวดหมู่ และวันที่ตรงกันทั้งหมด'
          : `พบ ${duplicateGroups.length} กลุ่มที่อาจซ้ำกัน ควรตรวจสอบอีกครั้ง`,
      passed: duplicateGroups.length === 0,
    },
  ];

  const allPassed = checks.every((c) => c.passed);

  return {
    allPassed,
    checks,
    invalidRecords,
    duplicateGroups,
    incomeSumFromCategoriesSatang,
    expenseSumFromCategoriesSatang,
    totalIncomeSatang: summary.totalIncomeSatang,
    totalExpenseSatang: summary.totalExpenseSatang,
    netBalanceSatang: summary.netBalanceSatang,
    reconciledDifferenceSatang,
    largestIncome,
    largestExpense,
    dateRange:
      earliestDate && latestDate ? { earliest: earliestDate, latest: latestDate } : null,
  };
}
