import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Minus, Plus } from 'lucide-react';
import {
  Category,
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
import { DonutChart } from './DonutChart';
import { MonthPicker } from './MonthPicker';

interface OverviewViewProps {
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  summary: LedgerSummary;
  categories: Category[];
  recentTransactions: Transaction[];
  onQuickAdd: (type: TransactionType) => void;
  onEditTransaction: (tx: Transaction) => void;
  onNavigateTab: (tab: 'categories' | 'transactions' | 'verify') => void;
  onJumpToCategory: (type: TransactionType, categoryId: string) => void;
  isSampleData: boolean;
  onClearSampleData: () => void;
}

export function OverviewView({
  selectedMonth,
  onSelectMonth,
  summary,
  categories,
  recentTransactions,
  onQuickAdd,
  onEditTransaction,
  onNavigateTab,
  onJumpToCategory,
  isSampleData,
  onClearSampleData,
}: OverviewViewProps) {
  const [chartType, setChartType] = useState<TransactionType>('expense');
  const [activeChartCategoryId, setActiveChartCategoryId] = useState<string | null>(null);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totalFlowSatang = summary.totalIncomeSatang + summary.totalExpenseSatang;
  const incomeShare =
    totalFlowSatang > 0 ? (summary.totalIncomeSatang / totalFlowSatang) * 100 : 0;
  const expenseShare =
    totalFlowSatang > 0 ? (summary.totalExpenseSatang / totalFlowSatang) * 100 : 0;

  const activeList =
    chartType === 'expense' ? summary.expenseByCategory : summary.incomeByCategory;
  const activeTotal =
    chartType === 'expense' ? summary.totalExpenseSatang : summary.totalIncomeSatang;

  const handleToggleChartType = (next: TransactionType) => {
    setChartType(next);
    setActiveChartCategoryId(null);
  };

  return (
    <div className="space-y-6">
      {isSampleData && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-100 border border-slate-200">
          <p className="text-sm text-slate-700 leading-relaxed">
            กำลังแสดงรายการตัวอย่างสำหรับนักเรียน คุณสามารถแก้ไข ลบ หรือล้างเพื่อเริ่มจดของตัวเองได้เลย
          </p>
          <button
            type="button"
            onClick={onClearSampleData}
            className="self-start sm:self-auto min-h-[38px] px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            เริ่มใหม่จาก 0
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">ภาพรวมการเงิน</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {formatMonthLabel(selectedMonth)}
            <span aria-hidden="true"> · </span>
            {summary.totalCount} รายการ
          </p>
        </div>
        <MonthPicker selectedMonth={selectedMonth} onChange={onSelectMonth} />
      </div>

      {/* Dominant Focal Card: Net Balance + Income / Expense split */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start lg:items-center">
          <div className="lg:col-span-6 space-y-2">
            <p className="text-sm font-medium text-slate-500">ยอดเงินคงเหลือสุทธิ</p>
            <p
              className={`font-mono text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums ${
                summary.netBalanceSatang < 0 ? 'text-rose-700' : 'text-slate-900'
              }`}
            >
              {formatBaht(summary.netBalanceSatang, { showSign: summary.netBalanceSatang < 0 })}
            </p>
            <p className="text-xs sm:text-sm text-slate-500 tabular-nums leading-relaxed">
              รายรับ {formatBaht(summary.totalIncomeSatang)} − รายจ่าย{' '}
              {formatBaht(summary.totalExpenseSatang)}
              {summary.savingsRate !== null && (
                <>
                  <span aria-hidden="true"> · </span>
                  {summary.netBalanceSatang >= 0
                    ? `เหลือเก็บ ${summary.savingsRate.toFixed(1)}%`
                    : `ใช้เกินรายรับ ${Math.abs(summary.savingsRate).toFixed(1)}%`}
                </>
              )}
            </p>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-6">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-medium text-teal-700">
                <ArrowDownLeft className="w-4 h-4 shrink-0" />
                <span>รายรับ</span>
              </div>
              <p className="font-mono text-xl sm:text-2xl font-semibold text-slate-900 tabular-nums mt-1.5 tracking-tight">
                {formatBaht(summary.totalIncomeSatang)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {summary.incomeCount} รายการ · {summary.incomeByCategory.length} หมวดหมู่
              </p>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-sm font-medium text-rose-700">
                <ArrowUpRight className="w-4 h-4 shrink-0" />
                <span>รายจ่าย</span>
              </div>
              <p className="font-mono text-xl sm:text-2xl font-semibold text-slate-900 tabular-nums mt-1.5 tracking-tight">
                {formatBaht(summary.totalExpenseSatang)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {summary.expenseCount} รายการ · {summary.expenseByCategory.length} หมวดหมู่
              </p>
            </div>
          </div>
        </div>

        {/* Income vs Expense proportion bar */}
        <div className="mt-6 space-y-2">
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
            {totalFlowSatang > 0 ? (
              <>
                <div
                  className="h-full bg-teal-600 transition-all duration-300"
                  style={{ width: `${incomeShare}%` }}
                />
                <div
                  className="h-full bg-rose-600 transition-all duration-300"
                  style={{ width: `${expenseShare}%` }}
                />
              </>
            ) : (
              <div className="h-full w-full bg-slate-200/70" />
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
            <span>สัดส่วนรายรับ {incomeShare.toFixed(0)}%</span>
            <span>สัดส่วนรายจ่าย {expenseShare.toFixed(0)}%</span>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onQuickAdd('income')}
            className="min-h-[48px] px-4 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>เพิ่มรายรับ</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickAdd('expense')}
            className="min-h-[48px] px-4 rounded-xl bg-rose-700 text-white text-sm font-semibold hover:bg-rose-800 active:scale-[0.99] transition-all flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Minus className="w-4 h-4 shrink-0" />
            <span>เพิ่มรายจ่าย</span>
          </button>
        </div>
      </section>

      {/* Main 2-column balanced section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Category Breakdown */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">สัดส่วนแยกหมวดหมู่</h2>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => handleToggleChartType('expense')}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartType === 'expense'
                    ? 'bg-white text-rose-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                รายจ่าย
              </button>
              <button
                type="button"
                onClick={() => handleToggleChartType('income')}
                className={`min-h-[34px] px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartType === 'income'
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                รายรับ
              </button>
            </div>
          </div>

          {activeList.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-700">
                ยังไม่มีรายการ{chartType === 'expense' ? 'รายจ่าย' : 'รายรับ'}ในช่วงนี้
              </p>
              <p className="text-xs text-slate-500 mt-1">
                กดปุ่มเพิ่ม{chartType === 'expense' ? 'รายจ่าย' : 'รายรับ'}ด้านบนเพื่อเริ่มจดบันทึก
              </p>
            </div>
          ) : (
            <div className="mt-5 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-6">
              <DonutChart
                items={activeList}
                totalSatang={activeTotal}
                centerLabel={chartType === 'expense' ? 'รายจ่ายรวม' : 'รายรับรวม'}
                activeCategoryId={activeChartCategoryId}
                onSelectCategory={setActiveChartCategoryId}
              />

              <div className="w-full flex-1 divide-y divide-slate-100">
                {activeList.map((item) => {
                  const isActive = activeChartCategoryId === item.category.id;
                  return (
                    <button
                      key={item.category.id}
                      type="button"
                      onMouseEnter={() => setActiveChartCategoryId(item.category.id)}
                      onMouseLeave={() => setActiveChartCategoryId(null)}
                      onClick={() => onJumpToCategory(chartType, item.category.id)}
                      className={`w-full py-2.5 px-2 -mx-2 rounded-lg text-left transition-colors cursor-pointer ${
                        isActive ? 'bg-slate-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: item.category.color }}
                            aria-hidden="true"
                          />
                          <span className="text-sm font-medium text-slate-900 truncate">
                            {item.category.name}
                          </span>
                        </div>
                        <span className="font-mono text-sm font-medium text-slate-900 tabular-nums shrink-0">
                          {formatBaht(item.totalSatang)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-3 pl-5">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(2, item.percentage)}%`,
                              backgroundColor: item.category.color,
                            }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 tabular-nums shrink-0 w-20 text-right">
                          {item.percentage.toFixed(1)}% · {item.count} ครั้ง
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">คลิกที่หมวดหมู่เพื่อดูรายละเอียด</span>
            <button
              type="button"
              onClick={() => onNavigateTab('categories')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-slate-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>ดูทุกหมวดหมู่</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Right: Recent Transactions */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">รายการล่าสุด</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('transactions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>ดูทั้งหมด</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-medium text-slate-700">ยังไม่มีรายการบันทึก</p>
              <p className="text-xs text-slate-500 mt-1">เริ่มเพิ่มรายรับหรือรายจ่ายรายการแรกของคุณได้เลย</p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {recentTransactions.map((tx) => {
                const cat = categoryMap.get(tx.categoryId);
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="w-full min-h-[60px] py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">{tx.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        <span>{tx.type === 'income' ? 'รายรับ' : 'รายจ่าย'}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{cat?.name || 'ไม่ระบุหมวด'}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{formatDateThai(tx.date)}</span>
                        <span className="hidden sm:inline">
                          <span aria-hidden="true"> · </span>
                          <span>{PAYMENT_METHOD_LABELS[tx.paymentMethod]}</span>
                        </span>
                      </p>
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
              })}
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>แตะรายการเพื่อแก้ไขหรือลบ</span>
            <button
              type="button"
              onClick={() => onNavigateTab('verify')}
              className="font-semibold text-slate-700 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
            >
              ตรวจสอบยอดเงิน
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
