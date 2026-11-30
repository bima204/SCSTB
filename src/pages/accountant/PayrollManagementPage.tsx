import React, { useState } from 'react';
import {
  Wallet,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  ArrowRight,
  Download,
  Printer,
} from 'lucide-react';
import { User, PurchaseAndExpense, Attendance, PayrollSlip, Sale, DeliveryOrder } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RupiahInput } from '../../components/common/RupiahInput';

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
  const [sales, setSales] = useState<Sale[]>(() => mockDatabaseService.getSales());
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>(() =>
    mockDatabaseService.getDeliveryOrders()
  );
  const [resolvingComplaintId, setResolvingComplaintId] = useState<string | null>(null);
  const [resolveLossAmount, setResolveLossAmount] = useState<number>(0);
  const [resolveNote, setResolveNote] = useState<string>('');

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

            <div className="flex flex-wrap items-center gap-2">
              {payrollSlips.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const rows = [
                        ['Periode', 'Karyawan', 'Role', 'Hari Kerja', 'Menit Telat', 'Gaji Pokok', 'Potongan', 'Gaji Bersih', 'Status Owner'],
                        ...payrollSlips.map((s) => [
                          s.period,
                          s.user_name,
                          s.role,
                          String(s.total_days_worked),
                          String(s.total_late_minutes),
                          String(s.base_wages),
                          String(s.deductions),
                          String(s.net_payout),
                          s.approval_status || 'PENDING_OWNER',
                        ]),
                      ];
                      const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `Rekap-Slip-Gaji-SCS-${new Date().toISOString().split('T')[0]}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="px-3.5 py-2.5 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ekspor Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak PDF</span>
                  </button>
                </>
              )}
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
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase border ${
                          slip.approval_status === 'APPROVED_OWNER'
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                            : slip.approval_status === 'RETURNED_TO_ACCOUNTANT'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                        }`}
                      >
                        {slip.approval_status === 'APPROVED_OWNER'
                          ? 'Disetujui Owner'
                          : slip.approval_status === 'RETURNED_TO_ACCOUNTANT'
                            ? 'Dikembalikan Owner'
                            : 'Menunggu Owner'}
                      </span>
                    </div>

                    {slip.owner_note && (
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-sans">
                        <strong>Catatan Owner ({slip.approved_by || 'Owner'}):</strong> {slip.owner_note}
                      </div>
                    )}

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
        /* Tab 2: Utang Supplier, Piutang Dapur MBG, Keluhan & Margin */
        <div className="space-y-5">
          {/* 1. Utang Supplier */}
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
                  {purchases.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400 font-sans">
                        Tidak ada faktur pembelian tempo ke supplier.
                      </td>
                    </tr>
                  ) : (
                    purchases.map((p) => (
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
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Pelunasan Piutang Dapur MBG (1-103) */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Pelunasan Piutang Dapur MBG / Faktur Tempo (1-103)
            </h3>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-[11px] border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3">No. Faktur</th>
                    <th className="p-3">Dapur MBG / Pembeli</th>
                    <th className="p-3">Jatuh Tempo</th>
                    <th className="p-3 text-right">Tagihan</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-center">Aksi Pelunasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {sales.filter((s) => s.payment_method === 'CREDIT' || s.payment_status === 'UNPAID').length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400 font-sans">
                        Tidak ada piutang faktur tempo dari Dapur MBG.
                      </td>
                    </tr>
                  ) : (
                    sales
                      .filter((s) => s.payment_method === 'CREDIT' || s.payment_status === 'UNPAID')
                      .map((s) => (
                        <tr key={s.id} className="hover:bg-white dark:hover:bg-zinc-900/40">
                          <td className="p-3 font-bold text-slate-800 dark:text-zinc-200">{s.receipt_number}</td>
                          <td className="p-3 text-slate-700 dark:text-zinc-200 font-sans font-semibold">
                            {s.customer_name || 'Dapur MBG'}
                          </td>
                          <td className="p-3 text-slate-500">{s.due_date || '-'}</td>
                          <td className="p-3 text-right font-bold tabular-nums">
                            Rp {s.grand_total.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase border ${
                                s.payment_status === 'PAID'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-rose-50 text-rose-700 border-rose-200'
                              }`}
                            >
                              {s.payment_status === 'PAID' ? 'LUNAS' : 'BELUM LUNAS'}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            {s.payment_status === 'PAID' ? (
                              <span className="text-[11px] text-emerald-600 font-sans font-semibold">Sudah Lunas</span>
                            ) : (
                              <div className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    mockDatabaseService.settleCustomerReceivable(s.id, 'BANK', currentUser);
                                    setSales(mockDatabaseService.getSales());
                                    setNotification({
                                      type: 'success',
                                      message: `Piutang ${s.customer_name} (${s.receipt_number}) sebesar Rp ${s.grand_total.toLocaleString('id-ID')} dilunasi via Bank (1-102 Dr vs 1-103 Cr).`,
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-sans font-semibold cursor-pointer"
                                >
                                  Lunasi Bank
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    mockDatabaseService.settleCustomerReceivable(s.id, 'CASH', currentUser);
                                    setSales(mockDatabaseService.getSales());
                                    setNotification({
                                      type: 'success',
                                      message: `Piutang ${s.customer_name} (${s.receipt_number}) dilunasi Tunai (1-101 Dr vs 1-103 Cr).`,
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] font-sans font-semibold cursor-pointer"
                                >
                                  Tunai
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. Tindak Lanjut Keluhan Pengiriman Lapangan (dari Pak Sodik) */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Tindak Lanjut Keluhan Pengiriman Lapangan (5-104)
            </h3>

            {(() => {
              const allComplaints = deliveryOrders.flatMap((d) =>
                (d.complaints || []).map((c) => ({ ...c, customer_name: d.customer_name }))
              );
              if (allComplaints.length === 0) {
                return (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    Belum ada laporan keluhan pengiriman dari distributor lapangan.
                  </p>
                );
              }
              return (
                <div className="space-y-3">
                  {allComplaints.map((c) => (
                    <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-bold text-slate-900">{c.do_number}</span> &bull;{' '}
                          <span className="font-bold text-slate-800">{c.customer_name}</span> &bull;{' '}
                          <span className="text-rose-700 font-bold">{c.issue_type} ({c.item_name} x{c.qty_affected})</span>
                        </div>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${
                            c.status === 'RESOLVED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="text-slate-600">{c.description}</p>

                      {c.status === 'OPEN' ? (
                        resolvingComplaintId === c.id ? (
                          <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                                  Beban Selisih / Kerugian 5-104 (Rp, 0 jika ganti barang):
                                </label>
                                <RupiahInput
                                  value={resolveLossAmount}
                                  onChange={setResolveLossAmount}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-xs font-bold text-right"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                                  Catatan Tindak Lanjut Akuntan:
                                </label>
                                <input
                                  type="text"
                                  value={resolveNote}
                                  onChange={(e) => setResolveNote(e.target.value)}
                                  placeholder="Misal: Potong tagihan / catat rusak 5-104..."
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                                />
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  mockDatabaseService.resolveDeliveryComplaint(
                                    c.do_number,
                                    c.id,
                                    resolveLossAmount,
                                    resolveNote || 'Ditindaklanjuti oleh Akuntan',
                                    currentUser
                                  );
                                  setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                                  setResolvingComplaintId(null);
                                  setNotification({
                                    type: 'success',
                                    message: `Keluhan ${c.do_number} (${c.item_name}) telah diselesaikan.`,
                                  });
                                }}
                                className="px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                              >
                                Selesaikan &amp; Catat Jurnal
                              </button>
                              <button
                                type="button"
                                onClick={() => setResolvingComplaintId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingComplaintId(c.id);
                              setResolveLossAmount(0);
                              setResolveNote('');
                            }}
                            className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer"
                          >
                            Tindak Lanjuti Keluhan
                          </button>
                        )
                      ) : (
                        <div className="text-[11px] text-emerald-700">
                          <strong>Diselesaikan oleh {c.resolved_by}:</strong> {c.resolution_note}
                          {c.loss_amount ? ` (Beban 5-104: Rp ${c.loss_amount.toLocaleString('id-ID')})` : ''}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>

          {/* 4. Rekap Margin Mark-Up per Dapur / Pengiriman */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Rekap Margin Mark-Up per Dapur MBG / Pengiriman
            </h3>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-[11px] border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3">No. Faktur</th>
                    <th className="p-3">Dapur MBG / Pelanggan</th>
                    <th className="p-3 text-right">Modal Beli (HPP)</th>
                    <th className="p-3 text-right">Harga Jual (Mark-Up)</th>
                    <th className="p-3 text-right">Margin Laba</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {sales.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-400 font-sans">
                        Belum ada faktur penjualan untuk dihitung margin mark-up-nya.
                      </td>
                    </tr>
                  ) : (
                    sales.map((s) => {
                      const margin = s.grand_total - s.total_cogs;
                      const pct = s.total_cogs > 0 ? ((margin / s.total_cogs) * 100).toFixed(1) : '0.0';
                      return (
                        <tr key={s.id} className="hover:bg-white dark:hover:bg-zinc-900/40">
                          <td className="p-3 font-bold text-slate-800">{s.receipt_number}</td>
                          <td className="p-3 font-sans font-semibold text-slate-700">{s.customer_name || 'Pelanggan Umum'}</td>
                          <td className="p-3 text-right tabular-nums text-slate-600">
                            Rp {s.total_cogs.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-right tabular-nums font-bold text-slate-900">
                            Rp {s.grand_total.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-right tabular-nums font-bold text-emerald-700">
                            Rp {margin.toLocaleString('id-ID')} ({pct}%)
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
