import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Category, DataAuditReport, Transaction } from '../types';
import { formatBaht, formatDateThai, formatSignedTypeBaht } from '../utils/money';
import { parseImportedJSON } from '../utils/storage';

interface VerificationViewProps {
  audit: DataAuditReport;
  transactions: Transaction[];
  categories: Category[];
  onExportCSV: () => void;
  onExportJSON: () => void;
  onImportData: (data: { categories: Category[]; transactions: Transaction[] }) => void;
  onRequestClearAll: () => void;
  onRequestLoadSample: () => void;
  onEditTransaction: (tx: Transaction) => void;
}

export function VerificationView({
  audit,
  transactions,
  categories,
  onExportCSV,
  onExportJSON,
  onImportData,
  onRequestClearAll,
  onRequestLoadSample,
  onEditTransaction,
}: VerificationViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<{
    kind: 'success' | 'error';
    message: string;
  } | null>(null);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = parseImportedJSON(text);
      if (result.error || !result.data) {
        setImportFeedback({
          kind: 'error',
          message: result.error || 'นำเข้าไฟล์ไม่สำเร็จ',
        });
      } else {
        onImportData(result.data);
        setImportFeedback({
          kind: 'success',
          message: `นำเข้าข้อมูลสำเร็จ ${result.data.transactions.length} รายการ และ ${result.data.categories.length} หมวดหมู่`,
        });
      }
    } catch {
      setImportFeedback({
        kind: 'error',
        message: 'ไม่สามารถอ่านไฟล์ได้ กรุณาลองใหม่อีกครั้ง',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          ความถูกต้องและจัดการข้อมูล
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          ตรวจสอบสมการสมดุลรายรับ–รายจ่าย และสำรองข้อมูลทั้งหมดไว้ในเครื่องของคุณ
        </p>
      </div>

      {/* Audit result summary */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            {audit.allPassed ? (
              <CheckCircle2 className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {audit.allPassed
                  ? 'ผลการตรวจสอบ: ข้อมูลถูกต้องและสมดุลครบทุกข้อ'
                  : 'ผลการตรวจสอบ: พบรายการที่ควรตรวจทานเพิ่มเติม'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                คำนวณด้วยหน่วยสตางค์จำนวนเต็ม เพื่อป้องกันเศษทศนิยมคลาดเคลื่อน
                {audit.dateRange && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>
                      ช่วงวันที่ {formatDateThai(audit.dateRange.earliest)} –{' '}
                      {formatDateThai(audit.dateRange.latest)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
          <span className="font-mono text-sm font-semibold text-slate-700 tabular-nums whitespace-nowrap">
            {transactions.length} รายการ
          </span>
        </div>

        {/* Reconciliation equation grid */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-100">
          <div>
            <p className="text-xs font-medium text-slate-500">รวมทุกหมวดรายรับ</p>
            <p className="font-mono text-lg font-semibold text-teal-700 tabular-nums mt-1">
              +{formatBaht(audit.incomeSumFromCategoriesSatang)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">รวมทุกหมวดรายจ่าย</p>
            <p className="font-mono text-lg font-semibold text-rose-700 tabular-nums mt-1">
              −{formatBaht(audit.expenseSumFromCategoriesSatang)}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">คงเหลือสุทธิ (ผลต่างตรวจสอบ)</p>
            <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums mt-1">
              {formatBaht(audit.netBalanceSatang, { showSign: audit.netBalanceSatang < 0 })}
              <span className="text-xs font-normal text-slate-500 ml-2">
                (คลาดเคลื่อน {formatBaht(audit.reconciledDifferenceSatang)})
              </span>
            </p>
          </div>
        </div>

        {/* Audit checks list */}
        <div className="mt-2 divide-y divide-slate-100">
          {audit.checks.map((check) => (
            <div key={check.id} className="py-3 flex items-start gap-3">
              {check.passed ? (
                <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">{check.label}</p>
                <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{check.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Duplicate warning drill-down if any */}
      {audit.duplicateGroups.length > 0 && (
        <section className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 sm:p-6 space-y-3">
          <h2 className="text-sm font-semibold text-amber-900">
            รายการที่อาจบันทึกซ้ำ ({audit.duplicateGroups.length} กลุ่ม)
          </h2>
          <p className="text-xs text-amber-800">
            ระบบตรวจพบรายการที่มีชื่อ ยอดเงิน หมวดหมู่ และวันที่ตรงกัน แตะเพื่อตรวจสอบหรือลบออกได้
          </p>
          <div className="divide-y divide-amber-200/70">
            {audit.duplicateGroups.map((group) => (
              <div key={group.key} className="py-2 space-y-1">
                {group.transactions.map((tx) => (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onEditTransaction(tx)}
                    className="w-full py-1.5 flex items-center justify-between gap-3 text-left hover:opacity-80 cursor-pointer"
                  >
                    <span className="text-sm text-amber-950 truncate">
                      {tx.title} · {categoryMap.get(tx.categoryId)?.name || ''} ·{' '}
                      {formatDateThai(tx.date)}
                    </span>
                    <span className="font-mono text-xs font-semibold text-amber-950 tabular-nums shrink-0">
                      {formatSignedTypeBaht(tx.type, tx.amountSatang)}
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sanity Check + Backup & Restore */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">จุดสังเกตสำหรับตรวจทานยอด</h2>
          <div className="divide-y divide-slate-100">
            <div className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-slate-500">รายรับสูงสุดต่อรายการ</p>
                <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                  {audit.largestIncome ? audit.largestIncome.title : 'ยังไม่มีข้อมูล'}
                </p>
                {audit.largestIncome && (
                  <p className="text-xs text-slate-500">
                    {categoryMap.get(audit.largestIncome.categoryId)?.name || ''} ·{' '}
                    {formatDateThai(audit.largestIncome.date)}
                  </p>
                )}
              </div>
              <span className="font-mono text-sm font-semibold text-teal-700 tabular-nums shrink-0">
                {audit.largestIncome ? `+${formatBaht(audit.largestIncome.amountSatang)}` : '—'}
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-slate-500">รายจ่ายสูงสุดต่อรายการ</p>
                <p className="text-sm font-medium text-slate-900 truncate mt-0.5">
                  {audit.largestExpense ? audit.largestExpense.title : 'ยังไม่มีข้อมูล'}
                </p>
                {audit.largestExpense && (
                  <p className="text-xs text-slate-500">
                    {categoryMap.get(audit.largestExpense.categoryId)?.name || ''} ·{' '}
                    {formatDateThai(audit.largestExpense.date)}
                  </p>
                )}
              </div>
              <span className="font-mono text-sm font-semibold text-rose-700 tabular-nums shrink-0">
                {audit.largestExpense ? `−${formatBaht(audit.largestExpense.amountSatang)}` : '—'}
              </span>
            </div>

            <div className="py-3">
              <p className="text-xs text-slate-500">ตำแหน่งจัดเก็บข้อมูล</p>
              <p className="text-sm text-slate-700 mt-0.5 leading-relaxed">
                บันทึกอัตโนมัติในเบราว์เซอร์เครื่องนี้ (localStorage) ไม่ส่งข้อมูลไปยังเซิร์ฟเวอร์ภายนอก
                ควรดาวน์โหลดไฟล์สำรองเป็นระยะ
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">สำรองและนำเข้าข้อมูล</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ส่งออกเป็นไฟล์ CSV เพื่อเปิดใน Excel/Google Sheets หรือ JSON สำหรับกู้คืนข้อมูล
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onExportCSV}
                disabled={transactions.length === 0}
                className="min-h-[46px] px-4 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                <span>ส่งออก CSV</span>
              </button>

              <button
                type="button"
                onClick={onExportJSON}
                className="min-h-[46px] px-4 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>สำรองไฟล์ JSON</span>
              </button>
            </div>

            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="sr-only"
                id="import-json-input"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[46px] px-4 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>กู้คืนข้อมูลจากไฟล์ JSON</span>
              </button>
            </div>

            {importFeedback && (
              <p
                className={`text-xs font-medium px-3 py-2.5 rounded-xl border ${
                  importFeedback.kind === 'success'
                    ? 'bg-teal-50 text-teal-800 border-teal-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {importFeedback.message}
              </p>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={onRequestLoadSample}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>โหลดข้อมูลตัวอย่าง</span>
            </button>

            <button
              type="button"
              onClick={onRequestClearAll}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>ล้างข้อมูลทั้งหมด</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
