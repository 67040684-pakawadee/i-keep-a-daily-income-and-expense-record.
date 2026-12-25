import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  Category,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types';
import { getTodayISO, isValidISODate, parseAmountToSatang } from '../utils/money';

interface TransactionModalProps {
  isOpen: boolean;
  initialType?: TransactionType;
  editingTransaction?: Transaction | null;
  categories: Category[];
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    type: TransactionType;
    amountSatang: number;
    categoryId: string;
    title: string;
    date: string;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => void;
  onDelete?: (id: string) => void;
}

const QUICK_AMOUNTS = [20, 50, 100, 500];

export function TransactionModal({
  isOpen,
  initialType = 'expense',
  editingTransaction,
  categories,
  onClose,
  onSave,
  onDelete,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(initialType);
  const [amountInput, setAmountInput] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{
    amount?: string;
    category?: string;
    title?: string;
    date?: string;
  }>({});
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!isOpen) return;

    setConfirmingDelete(false);
    setErrors({});

    if (editingTransaction) {
      setType(editingTransaction.type);
      const bahtStr =
        editingTransaction.amountSatang % 100 === 0
          ? String(editingTransaction.amountSatang / 100)
          : (editingTransaction.amountSatang / 100).toFixed(2);
      setAmountInput(bahtStr);
      setCategoryId(editingTransaction.categoryId);
      setTitle(editingTransaction.title);
      setDate(editingTransaction.date);
      setPaymentMethod(editingTransaction.paymentMethod);
      setNote(editingTransaction.note || '');
    } else {
      setType(initialType);
      setAmountInput('');
      const firstCat = categories.find((c) => c.type === initialType);
      setCategoryId(firstCat ? firstCat.id : '');
      setTitle('');
      setDate(getTodayISO());
      setPaymentMethod('transfer');
      setNote('');
    }
  }, [isOpen, editingTransaction, initialType, categories]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const matchesCurrent = categories.some((c) => c.id === categoryId && c.type === nextType);
    if (!matchesCurrent) {
      const first = categories.find((c) => c.type === nextType);
      setCategoryId(first ? first.id : '');
    }
    setErrors((prev) => ({ ...prev, category: undefined }));
  };

  const handleQuickAdd = (delta: number) => {
    const cleaned = amountInput.trim().replace(/,/g, '');
    const current = cleaned && /^\d+(\.\d{1,2})?$/.test(cleaned) ? Number(cleaned) : 0;
    const next = Math.round((current + delta) * 100) / 100;
    setAmountInput(String(next));
    setErrors((prev) => ({ ...prev, amount: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};

    const parsed = parseAmountToSatang(amountInput);
    if (parsed.error || parsed.satang === null) {
      nextErrors.amount = parsed.error || 'จำนวนเงินไม่ถูกต้อง';
    }

    const validCategory = categories.find((c) => c.id === categoryId && c.type === type);
    if (!validCategory) {
      nextErrors.category = 'กรุณาเลือกหมวดหมู่ให้ตรงกับประเภท';
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      nextErrors.title = 'กรุณากรอกชื่อรายการ เช่น ข้าวกลางวัน หรือ ค่าขนม';
    } else if (trimmedTitle.length > 80) {
      nextErrors.title = 'ชื่อรายการต้องยาวไม่เกิน 80 ตัวอักษร';
    }

    if (!isValidISODate(date)) {
      nextErrors.date = 'กรุณาเลือกวันที่ที่ถูกต้อง';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      id: editingTransaction?.id,
      type,
      amountSatang: parsed.satang!,
      categoryId,
      title: trimmedTitle,
      date,
      paymentMethod,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden animate-sheet-up border border-slate-200/80">
        {/* Grab handle on mobile */}
        <div className="flex sm:hidden justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 pt-3 sm:pt-5 pb-3 border-b border-slate-100">
          <h2 id="tx-modal-title" className="text-lg font-semibold text-slate-900">
            {editingTransaction ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable form body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-5">
          {/* Type segmented toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                type === 'expense'
                  ? 'bg-white text-rose-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              − รายจ่าย
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                type === 'income'
                  ? 'bg-white text-teal-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              + รายรับ
            </button>
          </div>

          {/* Amount input */}
          <div>
            <label htmlFor="tx-amount" className="block text-sm font-medium text-slate-700 mb-1.5">
              จำนวนเงิน (บาท)
            </label>
            <div className="relative">
              <span
                className={`absolute left-4 top-1/2 -translate-y-1/2 font-mono text-lg font-medium ${
                  type === 'income' ? 'text-teal-700' : 'text-rose-700'
                }`}
              >
                {type === 'income' ? '+฿' : '−฿'}
              </span>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                autoFocus={!editingTransaction}
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  setErrors((prev) => ({ ...prev, amount: undefined }));
                }}
                className={`w-full min-h-[52px] pl-12 pr-4 rounded-xl border text-right font-mono text-2xl font-semibold tabular-nums text-slate-900 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 transition-colors ${
                  errors.amount
                    ? 'border-rose-400 focus:ring-rose-200'
                    : 'border-slate-200 focus:border-slate-400 focus:ring-slate-200'
                }`}
              />
            </div>
            {errors.amount && (
              <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.amount}</p>
            )}
            <div className="flex items-center gap-2 mt-2">
              {QUICK_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => handleQuickAdd(amt)}
                  className="flex-1 min-h-[36px] rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-50 tabular-nums transition-colors cursor-pointer"
                >
                  +{amt}
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="tx-title" className="block text-sm font-medium text-slate-700 mb-1.5">
              ชื่อรายการ
            </label>
            <input
              id="tx-title"
              type="text"
              maxLength={80}
              placeholder={type === 'income' ? 'เช่น ค่าขนม, สอนพิเศษ' : 'เช่น ข้าวกลางวัน, ค่ารถเมล์'}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition-colors ${
                errors.title
                  ? 'border-rose-400 focus:ring-rose-200'
                  : 'border-slate-200 focus:border-slate-400 focus:ring-slate-200'
              }`}
            />
            {errors.title && (
              <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.title}</p>
            )}
          </div>

          {/* Category picker */}
          <div>
            <span className="block text-sm font-medium text-slate-700 mb-1.5">
              หมวดหมู่ ({type === 'income' ? 'รายรับ' : 'รายจ่าย'})
            </span>
            <div className="grid grid-cols-2 gap-2">
              {filteredCategories.map((cat) => {
                const selected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategoryId(cat.id);
                      setErrors((prev) => ({ ...prev, category: undefined }));
                    }}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-sm flex items-center gap-2.5 transition-colors cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white font-medium'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: selected ? '#FFFFFF' : cat.color,
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>
            {errors.category && (
              <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.category}</p>
            )}
          </div>

          {/* Date & Payment method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-date" className="block text-sm font-medium text-slate-700 mb-1.5">
                วันที่
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setErrors((prev) => ({ ...prev, date: undefined }));
                }}
                className={`w-full min-h-[46px] px-3.5 rounded-xl border text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition-colors ${
                  errors.date
                    ? 'border-rose-400 focus:ring-rose-200'
                    : 'border-slate-200 focus:border-slate-400 focus:ring-slate-200'
                }`}
              />
              {errors.date && (
                <p className="mt-1.5 text-xs font-medium text-rose-700">{errors.date}</p>
              )}
            </div>

            <div>
              <label htmlFor="tx-method" className="block text-sm font-medium text-slate-700 mb-1.5">
                ช่องทาง
              </label>
              <select
                id="tx-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200"
              >
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((method) => (
                  <option key={method} value={method}>
                    {PAYMENT_METHOD_LABELS[method]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Note */}
          <div>
            <label htmlFor="tx-note" className="block text-sm font-medium text-slate-700 mb-1.5">
              หมายเหตุเพิ่มเติม (ไม่บังคับ)
            </label>
            <textarea
              id="tx-note"
              rows={2}
              maxLength={200}
              placeholder="รายละเอียดเพิ่มเติม เช่น หารกับเพื่อน"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-200 resize-none"
            />
          </div>

          {/* Delete area for edit mode */}
          {editingTransaction && onDelete && (
            <div className="pt-2 border-t border-slate-100">
              {!confirmingDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>ลบรายการนี้</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-rose-50 border border-rose-200">
                  <span className="text-sm font-medium text-rose-900">ยืนยันลบรายการนี้ใช่ไหม?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingTransaction.id);
                        onClose();
                      }}
                      className="min-h-[36px] px-3 rounded-lg text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 cursor-pointer"
                    >
                      ยืนยันลบ
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer actions inside form */}
          <div className="flex items-center gap-3 pt-2 pb-safe">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none sm:min-w-[100px] min-h-[48px] px-4 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[48px] px-5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:scale-[0.99] transition-all cursor-pointer whitespace-nowrap"
            >
              {editingTransaction ? 'บันทึกการแก้ไข' : 'บันทึกรายการ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
