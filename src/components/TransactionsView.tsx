import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  Category,
  PAYMENT_METHOD_LABELS,
  Transaction,
  TransactionType,
} from '../types';
import {
  formatBaht,
  formatDateHeading,
  formatSignedTypeBaht,
} from '../utils/money';
import { MonthPicker } from './MonthPicker';

type FilterType = 'all' | TransactionType;
type SortMode = 'newest' | 'oldest' | 'highest' | 'lowest';

interface TransactionsViewProps {
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  transactions: Transaction[];
  categories: Category[];
  onEditTransaction: (tx: Transaction) => void;
  onQuickAdd: (type: TransactionType) => void;
}

export function TransactionsView({
  selectedMonth,
  onSelectMonth,
  transactions,
  categories,
  onEditTransaction,
  onQuickAdd,
}: TransactionsViewProps) {
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const availableCategories = useMemo(() => {
    if (filterType === 'all') return categories;
    return categories.filter((c) => c.type === filterType);
  }, [categories, filterType]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (selectedCategoryId !== 'all' && tx.categoryId !== selectedCategoryId) return false;
      if (q) {
        const catName = categoryMap.get(tx.categoryId)?.name.toLowerCase() || '';
        const haystack = `${tx.title} ${tx.note || ''} ${catName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'oldest') {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.createdAt.localeCompare(b.createdAt);
      }
      if (sortMode === 'highest') return b.amountSatang - a.amountSatang;
      if (sortMode === 'lowest') return a.amountSatang - b.amountSatang;
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [transactions, filterType, selectedCategoryId, searchQuery, sortMode, categoryMap]);

  const filteredTotals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amountSatang;
      else expense += tx.amountSatang;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  // Group by date only when sorted chronologically
  const groupedByDate = useMemo(() => {
    if (sortMode !== 'newest' && sortMode !== 'oldest') return null;
    const map = new Map<string, Transaction[]>();
    for (const tx of filtered) {
      const list = map.get(tx.date) || [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return Array.from(map.entries());
  }, [filtered, sortMode]);

  const handleFilterTypeChange = (next: FilterType) => {
    setFilterType(next);
    if (next !== 'all' && selectedCategoryId !== 'all') {
      const cat = categoryMap.get(selectedCategoryId);
      if (cat && cat.type !== next) {
        setSelectedCategoryId('all');
      }
    }
  };

  const renderTransactionRow = (tx: Transaction) => {
    const cat = categoryMap.get(tx.categoryId);
    return (
      <button
        key={tx.id}
        type="button"
        onClick={() => onEditTransaction(tx)}
        className="w-full min-h-[64px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <span
            className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
            style={{ backgroundColor: cat?.color || '#64748B' }}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900 truncate">{tx.title}</p>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              <span>{tx.type === 'income' ? 'รายรับ' : 'รายจ่าย'}</span>
              <span aria-hidden="true"> · </span>
              <span>{cat?.name || 'ไม่ระบุหมวด'}</span>
              <span aria-hidden="true"> · </span>
              <span>{PAYMENT_METHOD_LABELS[tx.paymentMethod]}</span>
              {(sortMode === 'highest' || sortMode === 'lowest') && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>{formatDateHeading(tx.date)}</span>
                </>
              )}
            </p>
            {tx.note && <p className="text-xs text-slate-400 mt-0.5 truncate">{tx.note}</p>}
          </div>
        </div>

        <span
          className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap shrink-0 ${
            tx.type === 'income' ? 'text-teal-700' : 'text-rose-700'
          }`}
        >
          {formatSignedTypeBaht(tx.type, tx.amountSatang)}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">รายการทั้งหมด</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            ค้นหา กรอง และแตะรายการเพื่อแก้ไขรายละเอียดได้ทันที
          </p>
        </div>
        <MonthPicker selectedMonth={selectedMonth} onChange={onSelectMonth} />
      </div>

      {/* Filters toolbar */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="ค้นหาชื่อรายการ, หมวดหมู่, หมายเหตุ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
            />
          </div>

          <div className="md:col-span-4 grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => handleFilterTypeChange('all')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filterType === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              ทั้งหมด
            </button>
            <button
              type="button"
              onClick={() => handleFilterTypeChange('income')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filterType === 'income' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              รายรับ
            </button>
            <button
              type="button"
              onClick={() => handleFilterTypeChange('expense')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filterType === 'expense' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
              }`}
            >
              รายจ่าย
            </button>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="เรียงลำดับ"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:border-slate-400"
            >
              <option value="newest">วันที่ล่าสุด</option>
              <option value="oldest">วันที่เก่าสุด</option>
              <option value="highest">ยอดมากไปน้อย</option>
              <option value="lowest">ยอดน้อยไปมาก</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <label htmlFor="tx-filter-cat" className="text-xs font-medium text-slate-500 whitespace-nowrap">
              หมวดหมู่:
            </label>
            <select
              id="tx-filter-cat"
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 bg-white focus:outline-none focus:border-slate-400"
            >
              <option value="all">ทุกหมวดหมู่</option>
              {availableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.type === 'income' ? 'รายรับ: ' : 'รายจ่าย: '}
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <p className="text-xs text-slate-600 tabular-nums">
            พบ {filtered.length} รายการ
            <span aria-hidden="true"> · </span>
            <span className="text-teal-700 font-medium">+{formatBaht(filteredTotals.income)}</span>
            <span aria-hidden="true"> / </span>
            <span className="text-rose-700 font-medium">−{formatBaht(filteredTotals.expense)}</span>
            <span aria-hidden="true"> · </span>
            <span className="text-slate-900 font-semibold">
              สุทธิ {formatBaht(filteredTotals.net, { showSign: filteredTotals.net < 0 })}
            </span>
          </p>
        </div>
      </section>

      {/* Transaction list */}
      {filtered.length === 0 ? (
        <section className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-base font-medium text-slate-800">ไม่พบรายการที่ตรงกับเงื่อนไข</p>
          <p className="text-sm text-slate-500 mt-1">
            ลองเปลี่ยนคำค้นหา ตัวกรองหมวดหมู่ หรือเพิ่มรายการใหม่
          </p>
          <button
            type="button"
            onClick={() => onQuickAdd('expense')}
            className="mt-5 inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มรายการใหม่</span>
          </button>
        </section>
      ) : groupedByDate ? (
        <div className="space-y-4">
          {groupedByDate.map(([dateKey, items]) => {
            const dayIncome = items
              .filter((i) => i.type === 'income')
              .reduce((s, i) => s + i.amountSatang, 0);
            const dayExpense = items
              .filter((i) => i.type === 'expense')
              .reduce((s, i) => s + i.amountSatang, 0);
            const dayNet = dayIncome - dayExpense;

            return (
              <section
                key={dateKey}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 bg-slate-50/80 border-b border-slate-100">
                  <span className="text-xs font-semibold text-slate-700">
                    {formatDateHeading(dateKey)}
                  </span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    รวมวัน {formatBaht(dayNet, { showSign: dayNet !== 0 })}
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {items.map(renderTransactionRow)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
          {filtered.map(renderTransactionRow)}
        </section>
      )}
    </div>
  );
}
