import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthLabel, getCurrentMonthKey, shiftMonthKey } from '../utils/money';

interface MonthPickerProps {
  selectedMonth: string; // 'YYYY-MM' or 'all'
  onChange: (monthKey: string) => void;
}

export function MonthPicker({ selectedMonth, onChange }: MonthPickerProps) {
  const isAll = selectedMonth === 'all';
  const currentMonth = getCurrentMonthKey();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
        <button
          type="button"
          onClick={() => {
            const base = isAll ? currentMonth : selectedMonth;
            onChange(shiftMonthKey(base, -1));
          }}
          aria-label="เดือนก่อนหน้า"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <span className="min-w-[132px] text-center text-sm font-semibold text-slate-900 px-2 whitespace-nowrap">
          {formatMonthLabel(selectedMonth)}
        </span>

        <button
          type="button"
          onClick={() => {
            const base = isAll ? currentMonth : selectedMonth;
            onChange(shiftMonthKey(base, 1));
          }}
          aria-label="เดือนถัดไป"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
        <button
          type="button"
          onClick={() => onChange(currentMonth)}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedMonth === currentMonth
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          เดือนนี้
        </button>
        <button
          type="button"
          onClick={() => onChange('all')}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isAll ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          ทั้งหมด
        </button>
      </div>
    </div>
  );
}
