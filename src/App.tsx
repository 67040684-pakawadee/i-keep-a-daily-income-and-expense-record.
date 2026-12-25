/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  ListOrdered,
  PieChart,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { CategoriesView } from './components/CategoriesView';
import { ConfirmDialog } from './components/ConfirmDialog';
import { OverviewView } from './components/OverviewView';
import { TransactionModal } from './components/TransactionModal';
import { TransactionsView } from './components/TransactionsView';
import { VerificationView } from './components/VerificationView';
import { DEFAULT_CATEGORIES, createStarterTransactions } from './data/defaults';
import {
  ActiveTab,
  AppDataState,
  Category,
  PaymentMethod,
  Transaction,
  TransactionType,
} from './types';
import {
  computeLedgerSummary,
  getCurrentMonthKey,
  runDataAudit,
} from './utils/money';
import {
  createId,
  exportAsCSV,
  exportAsJSON,
  loadAppData,
  saveAppData,
} from './utils/storage';

const NAV_ITEMS: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof LayoutGrid }[] = [
  { id: 'overview', label: 'ภาพรวม', mobileLabel: 'ภาพรวม', icon: LayoutGrid },
  { id: 'categories', label: 'แยกหมวดหมู่', mobileLabel: 'หมวดหมู่', icon: PieChart },
  { id: 'transactions', label: 'รายการทั้งหมด', mobileLabel: 'รายการ', icon: ListOrdered },
  { id: 'verify', label: 'ตรวจสอบข้อมูล', mobileLabel: 'ตรวจสอบ', icon: ShieldCheck },
];

export default function App() {
  const [data, setData] = useState<AppDataState>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());

  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>('expense');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(null);

  const [confirmState, setConfirmState] = useState<
    | null
    | { kind: 'clear-all' }
    | { kind: 'load-sample' }
    | { kind: 'delete-category'; categoryId: string; categoryName: string }
  >(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2400);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const periodTransactions = useMemo(() => {
    if (selectedMonth === 'all') return data.transactions;
    return data.transactions.filter((tx) => tx.date.startsWith(`${selectedMonth}-`));
  }, [data.transactions, selectedMonth]);

  const summary = useMemo(
    () => computeLedgerSummary(periodTransactions, data.categories),
    [periodTransactions, data.categories]
  );

  const recentTransactions = useMemo(() => {
    return [...periodTransactions]
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return b.createdAt.localeCompare(a.createdAt);
      })
      .slice(0, 6);
  }, [periodTransactions]);

  const audit = useMemo(
    () => runDataAudit(data.transactions, data.categories),
    [data.transactions, data.categories]
  );

  const handleOpenAdd = (type: TransactionType = 'expense') => {
    setEditingTransaction(null);
    setModalInitialType(type);
    setModalOpen(true);
  };

  const handleOpenEdit = (tx: Transaction) => {
    setEditingTransaction(tx);
    setModalInitialType(tx.type);
    setModalOpen(true);
  };

  const handleSaveTransaction = (payload: {
    id?: string;
    type: TransactionType;
    amountSatang: number;
    categoryId: string;
    title: string;
    date: string;
    paymentMethod: PaymentMethod;
    note?: string;
  }) => {
    const nowIso = new Date().toISOString();
    const txMonth = payload.date.slice(0, 7);

    if (payload.id) {
      setData((prev) => ({
        ...prev,
        isSampleData: false,
        transactions: prev.transactions.map((tx) =>
          tx.id === payload.id
            ? {
                ...tx,
                type: payload.type,
                amountSatang: payload.amountSatang,
                categoryId: payload.categoryId,
                title: payload.title,
                date: payload.date,
                paymentMethod: payload.paymentMethod,
                note: payload.note,
                updatedAt: nowIso,
              }
            : tx
        ),
      }));
      showToast('บันทึกการแก้ไขเรียบร้อย');
    } else {
      const newTx: Transaction = {
        id: createId('tx'),
        type: payload.type,
        amountSatang: payload.amountSatang,
        categoryId: payload.categoryId,
        title: payload.title,
        date: payload.date,
        paymentMethod: payload.paymentMethod,
        note: payload.note,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setData((prev) => ({
        ...prev,
        isSampleData: false,
        transactions: [newTx, ...prev.transactions],
      }));
      if (selectedMonth !== 'all' && selectedMonth !== txMonth) {
        setSelectedMonth(txMonth);
      }
      showToast(payload.type === 'income' ? 'บันทึกรายรับแล้ว' : 'บันทึกรายจ่ายแล้ว');
    }
  };

  const handleDeleteTransaction = (id: string) => {
    setData((prev) => ({
      ...prev,
      isSampleData: false,
      transactions: prev.transactions.filter((tx) => tx.id !== id),
    }));
    showToast('ลบรายการเรียบร้อย');
  };

  const handleAddCategory = (payload: { name: string; type: TransactionType; color: string }) => {
    const newCat: Category = {
      id: createId(payload.type === 'income' ? 'inc' : 'exp'),
      name: payload.name,
      type: payload.type,
      color: payload.color,
      isDefault: false,
    };
    setData((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
    showToast(`สร้างหมวดหมู่ "${payload.name}" แล้ว`);
  };

  const handleRequestDeleteCategory = (id: string) => {
    const cat = data.categories.find((c) => c.id === id);
    if (!cat) return;
    const isUsed = data.transactions.some((tx) => tx.categoryId === id);
    if (isUsed) {
      showToast('ไม่สามารถลบหมวดหมู่ที่มีรายการใช้งานอยู่ได้');
      return;
    }
    setConfirmState({ kind: 'delete-category', categoryId: id, categoryName: cat.name });
  };

  const handleConfirmAction = () => {
    if (!confirmState) return;
    if (confirmState.kind === 'clear-all') {
      setData({
        version: 1,
        categories: DEFAULT_CATEGORIES,
        transactions: [],
        isSampleData: false,
      });
      setSelectedMonth(getCurrentMonthKey());
      showToast('ล้างข้อมูลทั้งหมดเรียบร้อย');
    } else if (confirmState.kind === 'load-sample') {
      setData({
        version: 1,
        categories: DEFAULT_CATEGORIES,
        transactions: createStarterTransactions(),
        isSampleData: true,
      });
      setSelectedMonth(getCurrentMonthKey());
      showToast('โหลดข้อมูลตัวอย่างเรียบร้อย');
    } else if (confirmState.kind === 'delete-category') {
      setData((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== confirmState.categoryId),
      }));
      showToast(`ลบหมวดหมู่ "${confirmState.categoryName}" แล้ว`);
    }
    setConfirmState(null);
  };

  const handleImportData = (imported: { categories: Category[]; transactions: Transaction[] }) => {
    setData({
      version: 1,
      categories: imported.categories,
      transactions: imported.transactions,
      isSampleData: false,
    });
    setSelectedMonth('all');
    showToast(`นำเข้าข้อมูล ${imported.transactions.length} รายการแล้ว`);
  };

  const handleJumpToCategory = (_type: TransactionType, categoryId: string) => {
    setExpandedCategoryId(categoryId);
    setActiveTab('categories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 1-line brand wordmark — 4 concise single-line links — 1 primary action */}
      <header className="sticky top-0 z-30 h-12 md:h-16 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              handleChangeTab('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ตังค์ฉัน
          </a>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="เมนูหลัก"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleChangeTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-slate-900 border-slate-900 font-semibold'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => handleOpenAdd('expense')}
            className="min-h-[36px] md:min-h-[40px] px-3.5 md:px-4 rounded-xl bg-slate-900 text-white text-xs md:text-sm font-semibold hover:bg-slate-800 active:scale-[0.98] transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>เพิ่มรายการ</span>
          </button>
        </div>
      </header>

      {/* Main content area */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 md:py-8">
        {activeTab === 'overview' && (
          <OverviewView
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            summary={summary}
            categories={data.categories}
            recentTransactions={recentTransactions}
            onQuickAdd={handleOpenAdd}
            onEditTransaction={handleOpenEdit}
            onNavigateTab={handleChangeTab}
            onJumpToCategory={handleJumpToCategory}
            isSampleData={data.isSampleData}
            onClearSampleData={() => setConfirmState({ kind: 'clear-all' })}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesView
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            summary={summary}
            categories={data.categories}
            allTransactions={data.transactions}
            initialExpandedCategoryId={expandedCategoryId}
            onClearInitialExpanded={() => setExpandedCategoryId(null)}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleRequestDeleteCategory}
            onEditTransaction={handleOpenEdit}
            onQuickAdd={handleOpenAdd}
          />
        )}

        {activeTab === 'transactions' && (
          <TransactionsView
            selectedMonth={selectedMonth}
            onSelectMonth={setSelectedMonth}
            transactions={periodTransactions}
            categories={data.categories}
            onEditTransaction={handleOpenEdit}
            onQuickAdd={handleOpenAdd}
          />
        )}

        {activeTab === 'verify' && (
          <VerificationView
            audit={audit}
            transactions={data.transactions}
            categories={data.categories}
            onExportCSV={() => {
              exportAsCSV(data.transactions, data.categories);
              showToast('ส่งออกไฟล์ CSV เรียบร้อย');
            }}
            onExportJSON={() => {
              exportAsJSON(data);
              showToast('ดาวน์โหลดไฟล์สำรอง JSON เรียบร้อย');
            }}
            onImportData={handleImportData}
            onRequestClearAll={() => setConfirmState({ kind: 'clear-all' })}
            onRequestLoadSample={() => setConfirmState({ kind: 'load-sample' })}
            onEditTransaction={handleOpenEdit}
          />
        )}
      </main>

      {/* Quiet desktop footer */}
      <footer className="hidden md:block border-t border-slate-200/80 py-5">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 flex items-center justify-between text-xs text-slate-500">
          <span>ตังค์ฉัน — บันทึกรายรับรายจ่ายส่วนตัวสำหรับนักเรียน</span>
          <span>เก็บข้อมูลทั้งหมดในเบราว์เซอร์ของคุณ</span>
        </div>
      </footer>

      {/* Mobile bottom tab bar (h-14 = 56px + top header 48px = 104px, well under 15% cap) */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        aria-label="เมนูหลักบนมือถือ"
      >
        <div className="grid grid-cols-4 h-14 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleChangeTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  isActive ? 'text-slate-900' : 'text-slate-500 hover:text-slate-800'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} />
                <span className={`text-[11px] leading-tight whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-20 md:bottom-6 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-medium shadow-lg whitespace-nowrap animate-fade-in"
        >
          {toast}
        </div>
      )}

      {/* Add / Edit Transaction Modal (Bottom Sheet on mobile) */}
      <TransactionModal
        isOpen={modalOpen}
        initialType={modalInitialType}
        editingTransaction={editingTransaction}
        categories={data.categories}
        onClose={() => {
          setModalOpen(false);
          setEditingTransaction(null);
        }}
        onSave={handleSaveTransaction}
        onDelete={handleDeleteTransaction}
      />

      {/* Confirmation dialog */}
      <ConfirmDialog
        isOpen={confirmState !== null}
        title={
          confirmState?.kind === 'clear-all'
            ? 'ยืนยันล้างข้อมูลทั้งหมด?'
            : confirmState?.kind === 'load-sample'
              ? 'โหลดข้อมูลตัวอย่างใหม่?'
              : `ลบหมวดหมู่ "${confirmState?.categoryName || ''}"?`
        }
        description={
          confirmState?.kind === 'clear-all'
            ? 'รายการทั้งหมดที่คุณบันทึกไว้จะถูกลบออกจากเบราว์เซอร์นี้ และรีเซ็ตหมวดหมู่กลับเป็นค่าเริ่มต้น แนะนำให้สำรองไฟล์ JSON ก่อนหากต้องการเก็บข้อมูลเดิม'
            : confirmState?.kind === 'load-sample'
              ? 'ข้อมูลปัจจุบันจะถูกแทนที่ด้วยรายการตัวอย่างสำหรับนักเรียน'
              : 'หมวดหมู่นี้ยังไม่มีรายการใช้งาน จึงสามารถลบออกได้อย่างปลอดภัย'
        }
        confirmLabel={
          confirmState?.kind === 'clear-all'
            ? 'ล้างข้อมูล'
            : confirmState?.kind === 'load-sample'
              ? 'โหลดตัวอย่าง'
              : 'ลบหมวดหมู่'
        }
        destructive={confirmState?.kind !== 'load-sample'}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
