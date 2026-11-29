import React, { useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  ArrowRight,
} from 'lucide-react';
import { User, PurchaseAndExpense, Attendance, PayrollSlip } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';

interface PayrollManagementPageProps {
  currentUser: User;
  initialTab?: 'payroll' | 'debts';
  onNavigateTab?: (tab: 'payroll' | 'debts') => void;
}

export const PayrollManagementPage: React.FC<PayrollManagementPageProps> = ({
  currentUser,
  initialTab = 'payroll',
  onNavigateTab,
}) => {
  const [activeTab, setActiveTab] = useState<'payroll' | 'debts'>(initialTab);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleSelectTab = (tab: 'payroll' | 'debts') => {
    setActiveTab(tab);
    if (onNavigateTab) {
      onNavigateTab(tab);
    }
  };

  const purchases = mockDatabaseService
    .getPurchasesAndExpenses()
    .filter((p) => p.transaction_type === 'PURCHASE' && p.payment_method === 'CREDIT');

  const [attendances, setAttendances] = useState<Attendance[]>(mockDatabaseService.getAttendances());
  const [payrollSlips, setPayrollSlips] = useState<PayrollSlip[]>(mockDatabaseService.getPayrollSlips());

  const unpaidAttendances = attendances.filter((a) => !a.is_paid);
  const totalUnpaidWages = unpaidAttendances.reduce((acc, curr) => acc + curr.calculated_wage, 0);

  const handleGeneratePayroll = () => {
    if (unpaidAttendances.length === 0) {
      setNotification({
        type: 'error',
        message: 'Tidak ada rekap absensi karyawan yang belum dibayar.',
      });
      return;
    }

    const currentPeriod = 'November 2026';
    const result = mockDatabaseService.generateAndPayPayroll(currentPeriod, currentUser);

    setAttendances(mockDatabaseService.getAttendances());
    setPayrollSlips(mockDatabaseService.getPayrollSlips());

    setNotification({
      type: 'success',
      message: `Penggajian berhasil diproses! Sebanyak ${result.count} karyawan telah dibayarkan sebesar Rp ${result.totalPaid.toLocaleString(
        'id-ID'
      )} via Transfer Bank, dan jurnal Beban Gaji (5-102) vs Bank (1-102) telah diposting.`,
    });
  };

  const handlePaySupplier = (purchase: PurchaseAndExpense) => {
    mockDatabaseService.paySupplierDebt(purchase.id, purchase.total_amount, currentUser);
    setNotification({
      type: 'success',
      message: `Pelunasan utang faktur ${purchase.invoice_number} sebesar Rp ${purchase.total_amount.toLocaleString(
        'id-ID'
      )} ke ${purchase.supplier_name} berhasil! Jurnal Utang Supplier (2-101) vs Bank (1-102) telah diposting.`,
    });
  };

  return (
    <div className="space-y-5 text-slate-800 dark:text-zinc-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />
            Pusat Pembayaran Utang Pemasok &amp; Penggajian Karyawan
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Kelola kewajiban utang usaha ke supplier serta hitung otomatis slip gaji karyawan dari absensi live.
          </p>
        </div>
      </div>

      {notification && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 shadow-xs ${
            notification.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          )}
          <div className="flex-1 text-xs">
            <p className="font-bold">{notification.type === 'success' ? 'Berhasil' : 'Perhatian'}</p>
            <p className="mt-0.5">{notification.message}</p>
          </div>
          <button onClick={() => setNotification(null)} className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer">
            Tutup
          </button>
        </div>
      )}

      {activeTab === 'payroll' ? (
        <div className="space-y-4">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
                Rekap Upah Belum Dibayar (Unpaid Attendance Logs)
              </span>
              <div className="text-2xl font-black text-slate-900 dark:text-zinc-100 font-mono mt-1">
                Rp {totalUnpaidWages.toLocaleString('id-ID')}
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                {unpaidAttendances.length} shift kerja tercatat dari verifikasi absensi live webcam.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGeneratePayroll}
              disabled={unpaidAttendances.length === 0}
              className="px-6 py-2.5 rounded-lg font-semibold text-xs bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 disabled:opacity-40 text-white shadow-xs flex items-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <DollarSign className="w-4 h-4" />
              <span>Generate &amp; Bayar Gaji Bulanan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Pending Attendance Logs Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Daftar Log Absensi Karyawan Menunggu Payroll
            </h3>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-[11px] border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Nama Karyawan</th>
                    <th className="p-3">Shift</th>
                    <th className="p-3">Clock-In</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Terlambat</th>
                    <th className="p-3 text-right">Hak Upah Bersih</th>
                    <th className="p-3 text-center">Status Gaji</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {attendances.map((a) => (
                    <tr key={a.id} className="hover:bg-white dark:hover:bg-zinc-900/40">
                      <td className="p-3 text-slate-500">{a.date}</td>
                      <td className="p-3 font-bold text-slate-900 dark:text-zinc-200 font-sans">{a.user_name}</td>
                      <td className="p-3 text-slate-500 font-sans">{a.shift_name}</td>
                      <td className="p-3 text-slate-800 dark:text-zinc-200">{a.clock_in_time}</td>
                      <td className="p-3">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                            a.status === 'PRESENT'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300'
                              : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500 font-sans">
                        {a.late_minutes > 0 ? `${a.late_minutes} Menit` : '-'}
                      </td>
                      <td className="p-3 text-right font-black text-blue-600 dark:text-emerald-400">
                        Rp {a.calculated_wage.toLocaleString('id-ID')}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                            a.is_paid
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300'
                          }`}
                        >
                          {a.is_paid ? 'LUNAS' : 'PENDING'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payroll Slips Archive */}
          {payrollSlips.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
                Arsip Slip Gaji Karyawan yang Telah Dibayar
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {payrollSlips.map((slip) => (
                  <div
                    key={slip.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 space-y-2 text-xs font-mono shadow-2xs"
                  >
                    <div className="flex justify-between items-center border-b border-slate-200 dark:border-zinc-800 pb-2">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-zinc-100 font-sans text-sm">{slip.user_name}</span>
                        <span className="text-[10px] text-slate-500 block font-mono">
                          Periode: {slip.period} &bull; Ref: {slip.id}
                        </span>
                      </div>
                      <span className="text-[9px] px-2 py-0.5 rounded font-bold uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300">
                        DIBAYAR
                      </span>
                    </div>

                    <div className="space-y-1 text-slate-600 dark:text-zinc-300 text-[11px]">
                      <div className="flex justify-between">
                        <span>Total Kehadiran:</span>
                        <span className="font-bold">{slip.total_days_worked} Hari Kerja</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Keterlambatan:</span>
                        <span className="text-rose-600 font-bold">{slip.total_late_minutes} Menit ({slip.total_late_days} Hari)</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Gaji Pokok Kotor:</span>
                        <span>Rp {slip.base_wages.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between text-rose-600">
                        <span>Potongan Penalti Terlambat:</span>
                        <span>(Rp {slip.deductions.toLocaleString('id-ID')})</span>
                      </div>
                      <div className="flex justify-between font-bold text-sm text-zinc-900 dark:text-zinc-100 pt-1 border-t border-slate-200 dark:border-zinc-800">
                        <span>Take Home Pay:</span>
                        <span className="tabular-nums">Rp {slip.net_payout.toLocaleString('id-ID')}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Tab 2: Supplier Debts */
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
            Daftar Faktur Pembelian Tempo / Utang Supplier (2-101)
          </h3>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-[11px] border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="p-3">No. Faktur</th>
                  <th className="p-3">Nama Pemasok</th>
                  <th className="p-3">Jatuh Tempo</th>
                  <th className="p-3 text-right">Total Tagihan</th>
                  <th className="p-3 text-center">Status Verifikasi</th>
                  <th className="p-3 text-center">Aksi Pelunasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-white dark:hover:bg-zinc-900/40">
                    <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">{p.invoice_number}</td>
                    <td className="p-3 text-slate-700 dark:text-zinc-200 font-sans font-semibold">{p.supplier_name}</td>
                    <td className="p-3 text-slate-500">{p.due_date || '-'}</td>
                    <td className="p-3 text-right font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      Rp {p.total_amount.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                          p.status === 'APPROVED'
                            ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                            : 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => handlePaySupplier(p)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
                      >
                        Lunasi via Bank
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
