import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import {
  COLOR_PALETTE_EXPENSE,
  COLOR_PALETTE_INCOME,
  Category,
  CategorySummary,
  LedgerSummary,
  PAYMENT_METHOD_LABELS,
  Transaction,
  TransactionType,
} from '../types';
import {
  formatBaht,
  formatDateThai,
  formatMonthLabel,
  formatSignedTypeBaht,
} from '../utils/money';
import { MonthPicker } from './MonthPicker';

interface CategoriesViewProps {
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  summary: LedgerSummary;
  categories: Category[];
  allTransactions: Transaction[];
  initialExpandedCategoryId?: string | null;
  onClearInitialExpanded?: () => void;
  onAddCategory: (payload: { name: string; type: TransactionType; color: string }) => void;
  onDeleteCategory: (id: string) => void;
  onEditTransaction: (tx: Transaction) => void;
  onQuickAdd: (type: TransactionType) => void;
}

export function CategoriesView({
  selectedMonth,
  onSelectMonth,
  summary,
  categories,
  allTransactions,
  initialExpandedCategoryId,
  onClearInitialExpanded,
  onAddCategory,
  onDeleteCategory,
  onEditTransaction,
  onQuickAdd,
}: CategoriesViewProps) {
  const [expandedId, setExpandedId] = useState<string | null>(initialExpandedCategoryId || null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCatType, setNewCatType] = useState<TransactionType>('expense');
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE_EXPENSE[0]);
  const [catError, setCatError] = useState<string | null>(null);

  useEffect(() => {
    if (initialExpandedCategoryId) {
      setExpandedId(initialExpandedCategoryId);
      onClearInitialExpanded?.();
    }
  }, [initialExpandedCategoryId, onClearInitialExpanded]);

  const usageCountMap = new Map<string, number>();
  for (const tx of allTransactions) {
    usageCountMap.set(tx.categoryId, (usageCountMap.get(tx.categoryId) || 0) + 1);
  }

  const handleOpenAdd = (type: TransactionType) => {
    setNewCatType(type);
    setNewCatColor(
      type === 'income'
        ? COLOR_PALETTE_INCOME[categories.filter((c) => c.type === 'income').length % COLOR_PALETTE_INCOME.length]
        : COLOR_PALETTE_EXPENSE[categories.filter((c) => c.type === 'expense').length % COLOR_PALETTE_EXPENSE.length]
    );
    setNewCatName('');
    setCatError(null);
    setShowAddForm(true);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) {
      setCatError('กรุณากรอกชื่อหมวดหมู่');
      return;
    }
    const duplicate = categories.some(
      (c) => c.type === newCatType && c.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setCatError('มีหมวดหมู่ชื่อนี้อยู่แล้วในประเภทเดียวกัน');
      return;
    }
    onAddCategory({ name: trimmed, type: newCatType, color: newCatColor });
    setNewCatName('');
    setCatError(null);
    setShowAddForm(false);
  };

  const renderGroupSection = (
    type: TransactionType,
    totalSatang: number,
    count: number,
    summaries: CategorySummary[]
  ) => {
    const isIncome = type === 'income';
    const allCatsOfType = categories.filter((c) => c.type === type);
    const summaryMap = new Map(summaries.map((s) => [s.category.id, s]));
    const emptyCategories = allCatsOfType.filter((c) => !summaryMap.has(c.id));

    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className={`text-base font-semibold ${isIncome ? 'text-teal-800' : 'text-rose-800'}`}>
              {isIncome ? 'หมวดหมู่รายรับ' : 'หมวดหมู่รายจ่าย'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {summaries.length} หมวดที่มีรายการ · {count} รายการทั้งหมด
            </p>
          </div>
          <div className="text-right">
            <p
              className={`font-mono text-xl font-semibold tabular-nums tracking-tight ${
                isIncome ? 'text-teal-700' : 'text-rose-700'
              }`}
            >
              {isIncome ? '+' : '−'}
              {formatBaht(totalSatang)}
            </p>
            <button
              type="button"
              onClick={() => onQuickAdd(type)}
              className="mt-1 text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 cursor-pointer whitespace-nowrap"
            >
              + เพิ่ม{isIncome ? 'รายรับ' : 'รายจ่าย'}
            </button>
          </div>
        </div>

        {/* Active categories with breakdown */}
        {summaries.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-600">
              ไม่มีรายการ{isIncome ? 'รายรับ' : 'รายจ่าย'}ใน{formatMonthLabel(selectedMonth)}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 mt-1">
            {summaries.map((item) => {
              const isExpanded = expandedId === item.category.id;
              return (
                <div key={item.category.id} className="py-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : item.category.id)}
                    className="w-full text-left cursor-pointer group"
                    aria-expanded={isExpanded}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.category.color }}
                          aria-hidden="true"
                        />
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {item.category.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {formatBaht(item.totalSatang)}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-slate-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                    </div>

                    <div className="mt-2 pl-5.5">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(2, item.percentage)}%`,
                            backgroundColor: item.category.color,
                          }}
                        />
                      </div>
                      <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                        {item.percentage.toFixed(1)}% ของ{isIncome ? 'รายรับ' : 'รายจ่าย'}รวม
                        <span aria-hidden="true"> · </span>
                        {item.count} รายการ
                        <span aria-hidden="true"> · </span>
                        เฉลี่ย {formatBaht(item.averageSatang)}/ครั้ง
                      </p>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="mt-3 pl-5.5 space-y-1">
                      <div className="bg-slate-50 rounded-xl divide-y divide-slate-200/70 px-3">
                        {item.transactions.map((tx) => (
                          <button
                            key={tx.id}
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">{tx.title}</p>
                              <p className="text-xs text-slate-500">
                                {formatDateThai(tx.date)}
                                <span aria-hidden="true"> · </span>
                                {PAYMENT_METHOD_LABELS[tx.paymentMethod]}
                              </p>
                            </div>
                            <span
                              className={`font-mono text-xs sm:text-sm font-semibold tabular-nums shrink-0 ${
                                isIncome ? 'text-teal-700' : 'text-rose-700'
                              }`}
                            >
                              {formatSignedTypeBaht(tx.type, tx.amountSatang)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Categories with no transactions in this period */}
        {emptyCategories.length > 0 && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="text-xs font-medium text-slate-500 mb-2">
              หมวดหมู่ที่ยังไม่มีรายการในช่วงนี้
            </p>
            <div className="space-y-1">
              {emptyCategories.map((cat) => {
                const totalUsed = usageCountMap.get(cat.id) || 0;
                const canDelete = !cat.isDefault && totalUsed === 0;
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between py-1.5 text-sm text-slate-500"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full opacity-60 shrink-0"
                        style={{ backgroundColor: cat.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{cat.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs tabular-nums text-slate-400">฿0</span>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDeleteCategory(cat.id)}
                          aria-label={`ลบหมวดหมู่ ${cat.name}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-auto pt-4">
          <button
            type="button"
            onClick={() => handleOpenAdd(type)}
            className="w-full min-h-[42px] px-3 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>สร้างหมวดหมู่{isIncome ? 'รายรับ' : 'รายจ่าย'}ใหม่</span>
          </button>
        </div>
      </section>
    );
  };

  const palette = newCatType === 'income' ? COLOR_PALETTE_INCOME : COLOR_PALETTE_EXPENSE;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">สรุปแยกหมวดหมู่</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            แยกรายรับและรายจ่ายแต่ละหมวดหมู่ออกจากกันอย่างชัดเจน
          </p>
        </div>
        <MonthPicker selectedMonth={selectedMonth} onChange={onSelectMonth} />
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreateCategory}
          className="bg-white border border-slate-300 rounded-2xl p-5 space-y-4 animate-fade-in"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">สร้างหมวดหมู่ใหม่</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setNewCatType('expense');
                  setNewCatColor(COLOR_PALETTE_EXPENSE[0]);
                  setCatError(null);
                }}
                className={`min-h-[32px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  newCatType === 'expense' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                รายจ่าย
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewCatType('income');
                  setNewCatColor(COLOR_PALETTE_INCOME[0]);
                  setCatError(null);
                }}
                className={`min-h-[32px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                  newCatType === 'income' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                รายรับ
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-7">
              <label htmlFor="new-cat-name" className="block text-xs font-medium text-slate-600 mb-1">
                ชื่อหมวดหมู่
              </label>
              <input
                id="new-cat-name"
                type="text"
                maxLength={32}
                placeholder={newCatType === 'income' ? 'เช่น ค่าช่วยวิจัย' : 'เช่น กาแฟ / ชานม'}
                value={newCatName}
                onChange={(e) => {
                  setNewCatName(e.target.value);
                  setCatError(null);
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              />
              {catError && <p className="text-xs font-medium text-rose-700 mt-1">{catError}</p>}
            </div>

            <div className="sm:col-span-5">
              <span className="block text-xs font-medium text-slate-600 mb-1.5">สีประจำหมวดหมู่</span>
              <div className="flex items-center flex-wrap gap-2">
                {palette.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewCatColor(color)}
                    aria-label={`เลือกสี ${color}`}
                    className={`w-8 h-8 rounded-full transition-transform cursor-pointer ${
                      newCatColor === color ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : ''
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[40px] px-4 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              เพิ่มหมวดหมู่
            </button>
          </div>
        </form>
      )}

      {/* Side-by-side separation of Income vs Expense categories */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {renderGroupSection(
          'income',
          summary.totalIncomeSatang,
          summary.incomeCount,
          summary.incomeByCategory
        )}
        {renderGroupSection(
          'expense',
          summary.totalExpenseSatang,
          summary.expenseCount,
          summary.expenseByCategory
        )}
      </div>
    </div>
  );
}
