import { Category, Transaction } from '../types';

export const DEFAULT_CATEGORIES: Category[] = [
  // Income categories
  { id: 'inc-allowance', name: 'ค่าขนม / เงินเดือน', type: 'income', color: '#0F766E', isDefault: true },
  { id: 'inc-parttime', name: 'งานพาร์ทไทม์', type: 'income', color: '#047857', isDefault: true },
  { id: 'inc-scholarship', name: 'ทุนการศึกษา', type: 'income', color: '#0369A1', isDefault: true },
  { id: 'inc-sell', name: 'ขายของ / ฟรีแลนซ์', type: 'income', color: '#4338CA', isDefault: true },
  { id: 'inc-other', name: 'รายรับอื่นๆ', type: 'income', color: '#0E7490', isDefault: true },

  // Expense categories
  { id: 'exp-food', name: 'อาหารและเครื่องดื่ม', type: 'expense', color: '#BE123C', isDefault: true },
  { id: 'exp-transport', name: 'ค่าเดินทาง', type: 'expense', color: '#C2410C', isDefault: true },
  { id: 'exp-education', name: 'การเรียน / อุปกรณ์', type: 'expense', color: '#475569', isDefault: true },
  { id: 'exp-housing', name: 'ค่าหอพัก / สาธารณูปโภค', type: 'expense', color: '#B45309', isDefault: true },
  { id: 'exp-lifestyle', name: 'ของใช้ส่วนตัว', type: 'expense', color: '#6D28D9', isDefault: true },
  { id: 'exp-fun', name: 'บันเทิง / สังสรรค์', type: 'expense', color: '#9D174D', isDefault: true },
  { id: 'exp-other', name: 'รายจ่ายอื่นๆ', type: 'expense', color: '#334155', isDefault: true },
];

function getDateInMonth(year: number, monthIndex0: number, day: number): string {
  const maxDay = new Date(year, monthIndex0 + 1, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), maxDay);
  const mm = String(monthIndex0 + 1).padStart(2, '0');
  const dd = String(safeDay).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

export function createStarterTransactions(now: Date = new Date()): Transaction[] {
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const iso = now.toISOString();

  const d = (offsetFromStart: number, fallbackDay?: number) => {
    const target = fallbackDay ? Math.min(today, fallbackDay) : Math.max(1, today - offsetFromStart);
    return getDateInMonth(year, month, target);
  };

  return [
    {
      id: 'sample-1',
      type: 'income',
      amountSatang: 600000,
      categoryId: 'inc-allowance',
      title: 'เงินรายเดือนจากที่บ้าน',
      date: d(0, 1),
      paymentMethod: 'transfer',
      note: 'โอนเข้าบัญชีค่าใช้จ่ายประจำเดือน',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-2',
      type: 'income',
      amountSatang: 120000,
      categoryId: 'inc-parttime',
      title: 'สอนพิเศษคณิตศาสตร์ ม.ต้น',
      date: d(0, Math.max(2, Math.min(today, 8))),
      paymentMethod: 'transfer',
      note: 'สอน 2 ครั้ง ครั้งละ 600 บาท',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-3',
      type: 'income',
      amountSatang: 45000,
      categoryId: 'inc-sell',
      title: 'ขายหนังสือเรียนมือสอง',
      date: d(0, Math.max(3, Math.min(today, 14))),
      paymentMethod: 'cash',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-4',
      type: 'expense',
      amountSatang: 280000,
      categoryId: 'exp-housing',
      title: 'ค่าหอพักและค่าน้ำไฟ',
      date: d(0, 2),
      paymentMethod: 'transfer',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-5',
      type: 'expense',
      amountSatang: 18500,
      categoryId: 'exp-food',
      title: 'ข้าวกลางวันและชาเย็นหน้า ม.',
      date: d(0),
      paymentMethod: 'transfer',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-6',
      type: 'expense',
      amountSatang: 6500,
      categoryId: 'exp-food',
      title: 'ข้าวไข่เจียวหมูสับ + น้ำเปล่า',
      date: d(1),
      paymentMethod: 'cash',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-7',
      type: 'expense',
      amountSatang: 32000,
      categoryId: 'exp-transport',
      title: 'เติมบัตรรถไฟฟ้า BTS',
      date: d(2),
      paymentMethod: 'transfer',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-8',
      type: 'expense',
      amountSatang: 24500,
      categoryId: 'exp-education',
      title: 'ถ่ายเอกสารชีทและปากกาไฮไลต์',
      date: d(3),
      paymentMethod: 'cash',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-9',
      type: 'expense',
      amountSatang: 19900,
      categoryId: 'exp-fun',
      title: 'ดูหนังกับเพื่อนวันเสาร์',
      date: d(4),
      paymentMethod: 'card',
      createdAt: iso,
      updatedAt: iso,
    },
    {
      id: 'sample-10',
      type: 'expense',
      amountSatang: 14900,
      categoryId: 'exp-lifestyle',
      title: 'แชมพูและสบู่เหลว',
      date: d(5),
      paymentMethod: 'transfer',
      createdAt: iso,
      updatedAt: iso,
    },
  ];
}
