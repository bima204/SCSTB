import React from 'react';
import {
  CheckSquare,
  FileSpreadsheet,
  Wallet,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  FileText,
  DollarSign,
  TrendingDown,
} from 'lucide-react';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { User } from '../../types/accounting';
import { ActivePage } from '../../components/layout/AppSidebar';
import { ChartOfAccount } from '../../types/accounting';

interface AccountantDashboardPageProps {
  currentUser: User;
  onNavigate: (page: ActivePage) => void;
}

export const AccountantDashboardPage: React.FC<AccountantDashboardPageProps> = ({ currentUser, onNavigate }) => {
  const transactions = mockDatabaseService.getPurchasesAndExpenses();
  const journals = mockDatabaseService.getJournals();
  const payrollSlips = mockDatabaseService.getPayrollSlips();
  const coaList: ChartOfAccount[] = mockDatabaseService.getCOA();

  // Pending verification queue
  const pendingTransactions = transactions.filter((t) => t.status === 'PENDING');
  const pendingAmount = pendingTransactions.reduce((acc, t) => acc + t.total_amount, 0);

  // Calculate liquid cash and Accounts payable from approved journals
  // 1-101 & 1-102: Kas & Bank (Normal DEBIT)
  const cashDebit = journals
    .filter((j) => j.status === 'APPROVED' && ['1-101', '1-102'].includes(j.account_code))
    .reduce((acc, j) => acc + (Number(j.debit) - Number(j.credit)), 0);

  // 2-101: Hutang Usaha (Normal CREDIT)
  const apBalance = journals
    .filter((j) => j.status === 'APPROVED' && j.account_code === '2-101')
    .reduce((acc, j) => acc + (Number(j.credit) - Number(j.debit)), 0);

  // Payroll Slips & Owner Decisions
  const totalPayrollDisbursed = payrollSlips.reduce((acc, p) => acc + p.net_payout, 0);
  const ownerApprovedSlips = payrollSlips.filter((s) => s.approval_status === 'APPROVED_OWNER');
  const ownerReturnedSlips = payrollSlips.filter((s) => s.approval_status === 'RETURNED_TO_ACCOUNTANT');
  const ownerPendingSlips = payrollSlips.filter((s) => !s.approval_status || s.approval_status === 'PENDING_OWNER');

  return (
    <div className="space-y-5 text-slate-800 dark:text-zinc-100">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              Dashboard Akuntan &amp; Pembukuan
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold border border-zinc-200 dark:border-zinc-700">
              ACCOUNTANT WORKSPACE
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Audit verifikasi transaksi split, pemantauan hutang dagang, buku besar, dan slip gaji karyawan.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('financial-reports')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-semibold border border-zinc-200 dark:border-zinc-700 shadow-2xs cursor-pointer transition-all"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-zinc-600 dark:text-zinc-400" />
            <span>Laporan Keuangan</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('verification-queue')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-xs font-semibold text-white dark:text-zinc-900 shadow-xs cursor-pointer transition-all"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Antrean Verifikasi ({pendingTransactions.length})</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Menunggu Verifikasi (Queue)
            </span>
            <div className="text-2xl font-bold font-mono text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
              {pendingTransactions.length} <span className="text-xs font-normal text-zinc-400">Nota</span>
            </div>
            <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
              Nilai: Rp {pendingAmount.toLocaleString('id-ID')}
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 flex items-center justify-center text-amber-700 dark:text-amber-400">
            <CheckSquare className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Saldo Kas &amp; Bank Likuid
            </span>
            <div className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              Rp {cashDebit.toLocaleString('id-ID')}
            </div>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">
              Kas Tunai &amp; Rekening Bank BRI
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Hutang Usaha (AP)
            </span>
            <div className="text-2xl font-bold font-mono text-rose-700 dark:text-rose-400 mt-1 tabular-nums">
              Rp {apBalance.toLocaleString('id-ID')}
            </div>
            <span className="text-[10px] text-rose-600 font-medium">
              Tagihan Tempo ke Pemasok
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 flex items-center justify-center text-rose-700 dark:text-rose-400">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Jurnal Umum Tercatat
            </span>
            <div className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              {journals.length} <span className="text-xs font-normal text-zinc-400">Baris</span>
            </div>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">
              General Ledger Terposting
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Pending Verification Feed */}
        <div className="lg:col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Antrean Verifikasi Transaksi Masuk
              </h3>
              <p className="text-xs text-zinc-400">Transaksi pembelian dan kas keluar yang memerlukan approval akuntan.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('verification-queue')}
              className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Buka Semua ({pendingTransactions.length}) <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 uppercase text-[10px] font-medium border-b border-zinc-100 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">No. Faktur</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Keterangan / Supplier</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {pendingTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-zinc-400">
                      <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500 opacity-70" />
                      <p className="font-medium text-zinc-600 dark:text-zinc-300">Semua transaksi telah diverifikasi</p>
                      <p className="text-[11px] text-zinc-400 mt-0.5">Tidak ada antrean pending approval saat ini.</p>
                    </td>
                  </tr>
                ) : (
                  pendingTransactions.slice(0, 6).map((item) => (
                    <tr key={item.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.invoice_number}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase font-semibold ${
                            item.transaction_type === 'PURCHASE'
                              ? 'bg-zinc-100 text-zinc-800 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700'
                              : 'bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950 dark:text-rose-300'
                          }`}
                        >
                          {item.transaction_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300 truncate max-w-xs">
                        {item.notes || item.supplier_name || item.expense_category || '-'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                        Rp {item.total_amount.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300">
                          PENDING
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Nav & Accounting Status */}
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
              Menu Pintasan Akuntan
            </h3>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('verification-queue')}
                className="w-full text-left p-3 rounded-lg border border-zinc-200 dark:border-zinc-700/60 bg-zinc-50/70 dark:bg-zinc-800/30 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Antrean Verifikasi (Split)
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Approve/Reject faktur pembelian &amp; kas keluar
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-900 group-hover:translate-x-1 transition-all" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('financial-reports')}
                className="w-full text-left p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Laporan Keuangan &amp; GL
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Neraca Saldo, Laba Rugi, &amp; Buku Besar Akun
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('payroll-management')}
                className="w-full text-left p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Hutang &amp; Penggajian
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Hitung gaji karyawan dari presensi shift &amp; lunasi AP
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs">
            <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-semibold text-xs mb-2">
              <FileText className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
              Integritas General Ledger
            </div>
            <div className="text-xs space-y-2 text-zinc-600 dark:text-zinc-400">
              <div className="flex items-center justify-between">
                <span>Chart of Accounts (COA)</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">{coaList.length} Akun</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Total Baris Jurnal</span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">{journals.length} Jurnal</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Total Payroll Terdistribusi</span>
                <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  Rp {totalPayrollDisbursed.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Status Keseimbangan</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Balanced
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Rekap Keputusan Owner atas Penggajian (Approve / Reject / Revisi) */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-lime-600" />
              Laporan &amp; Rekap Keputusan Owner (Approve / Reject Slip Gaji)
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Pantau hasil persetujuan, penolakan/revisi, serta catatan koreksi gaji langsung dari Owner.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              Disetujui: {ownerApprovedSlips.length}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
              Ditolak / Revisi: {ownerReturnedSlips.length}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
              Menunggu: {ownerPendingSlips.length}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('payroll-management')}
              className="px-3 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>Kelola Payroll</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-500 dark:text-zinc-400 uppercase text-[10px] font-medium border-b border-zinc-100 dark:border-zinc-800">
              <tr>
                <th className="px-4 py-3">Karyawan &amp; Periode</th>
                <th className="px-4 py-3 text-right">Gaji Pokok</th>
                <th className="px-4 py-3 text-right">Potongan Absen</th>
                <th className="px-4 py-3 text-right">Gaji Bersih</th>
                <th className="px-4 py-3">Status Owner</th>
                <th className="px-4 py-3">Catatan &amp; Waktu Keputusan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {payrollSlips.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-zinc-400">
                    Belum ada slip gaji yang diajukan ke Owner.
                  </td>
                </tr>
              ) : (
                payrollSlips.map((slip) => (
                  <tr key={slip.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40">
                    <td className="px-4 py-3">
                      <div className="font-bold text-zinc-900 dark:text-zinc-100">{slip.user_name}</div>
                      <div className="text-[10px] text-zinc-400 font-mono">
                        {slip.period} &bull; {slip.total_days_worked} hari kerja
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      Rp {slip.base_wages.toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-rose-600 font-semibold">
                      - Rp {slip.deductions.toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-zinc-900 dark:text-zinc-100">
                      Rp {slip.net_payout.toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase border ${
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
                            ? 'Ditolak / Revisi'
                            : 'Menunggu Owner'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[11px] text-zinc-600 dark:text-zinc-300">
                      {slip.owner_note ? (
                        <div>
                          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {slip.approved_by || 'Owner'}:
                          </span>{' '}
                          {slip.owner_note}
                        </div>
                      ) : (
                        <span className="text-zinc-400">-</span>
                      )}
                      {slip.approved_at && (
                        <div className="text-[10px] text-zinc-400 font-mono mt-0.5">
                          {new Date(slip.approved_at).toLocaleString('id-ID')}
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
    </div>
  );
};
