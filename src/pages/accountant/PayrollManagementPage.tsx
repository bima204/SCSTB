import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { apiClient } from '../../services/apiClient';
import {
  Wallet,
  CheckCircle2,
  AlertCircle,
  DollarSign,
  ArrowRight,
  Download,
  Printer,
  Calendar,
  Eye,
  X,
} from 'lucide-react';
import { User, PurchaseAndExpense, Attendance, PayrollSlip, Sale, DeliveryOrder } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RupiahInput } from '../../components/common/RupiahInput';
import { PopupAlertModal } from '../../components/common/PopupAlertModal';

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

  const getCreditPurchases = () =>
    mockDatabaseService
      .getPurchasesAndExpenses()
      .filter((p) => p.transaction_type === 'PURCHASE' && p.payment_method === 'CREDIT');

  const getPaidPurchaseIds = () =>
    new Set(
      mockDatabaseService
        .getJournals()
        .filter((j) => j.id.startsWith('gl-pay-') && j.id.endsWith('-dr'))
        .map((j) => j.source_document_id)
    );

  const [purchases, setPurchases] = useState<PurchaseAndExpense[]>(getCreditPurchases);
  const [paidPurchaseIds, setPaidPurchaseIds] = useState<Set<string>>(getPaidPurchaseIds);

  const [attendances, setAttendances] = useState<Attendance[]>(mockDatabaseService.getAttendances());
  const [payrollSlips, setPayrollSlips] = useState<PayrollSlip[]>(mockDatabaseService.getPayrollSlips());
  const [sales, setSales] = useState<Sale[]>(() => mockDatabaseService.getSales());
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>(() =>
    mockDatabaseService.getDeliveryOrders()
  );
  const [resolvingComplaintId, setResolvingComplaintId] = useState<string | null>(null);
  const [resolveLossAmount, setResolveLossAmount] = useState<number>(0);
  const [resolveNote, setResolveNote] = useState<string>('');
  const [monthFilter, setMonthFilter] = useState<string>('ALL');
  const [detailGroup, setDetailGroup] = useState<{
    monthLabel: string;
    userName: string;
    rows: Attendance[];
  } | null>(null);
  const [isPrintPayrollOpen, setIsPrintPayrollOpen] = useState(false);
  const [usersList, setUsersList] = useState<User[]>(() => mockDatabaseService.getUsers());
  const [previewComplaintPhoto, setPreviewComplaintPhoto] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    mockDatabaseService
      .syncWithDatabase()
      .then((ok) => {
        if (!ok || !mounted) return;
        setPurchases(getCreditPurchases());
        setPaidPurchaseIds(getPaidPurchaseIds());
        setAttendances(mockDatabaseService.getAttendances());
        setPayrollSlips(mockDatabaseService.getPayrollSlips());
        setSales(mockDatabaseService.getSales());
        setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
        setUsersList(mockDatabaseService.getUsers());
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [activeTab]);

  useEffect(() => {
    if (isPrintPayrollOpen) {
      apiClient
        .getUsers()
        .then((dbUsers) => {
          if (Array.isArray(dbUsers) && dbUsers.length > 0) {
            setUsersList(dbUsers);
          }
        })
        .catch(() => {});
    }
  }, [isPrintPayrollOpen]);
  const disbursementDay = mockDatabaseService.getPayrollDisbursementDay();

  const formatMonthLabel = (ym: string) => {
    const [y, m] = ym.split('-').map(Number);
    if (!y || !m) return ym;
    return new Date(y, m - 1, 1).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  };

  const monthOptions = Array.from(
    new Set(attendances.map((a) => String(a.date || '').slice(0, 7)).filter((ym) => ym.length === 7))
  ).sort((a, b) => b.localeCompare(a));

  const monthlyGroups = (() => {
    const map = new Map<
      string,
      {
        key: string;
        monthKey: string;
        monthLabel: string;
        userId: string;
        userName: string;
        daysWorked: number;
        totalLateMinutes: number;
        totalNetWage: number;
        allPaid: boolean;
        rows: Attendance[];
      }
    >();

    for (const a of attendances) {
      const monthKey = String(a.date || '').slice(0, 7) || 'Lainnya';
      if (monthFilter !== 'ALL' && monthKey !== monthFilter) continue;
      const key = `${monthKey}__${a.user_id}`;
      const existing = map.get(key);
      if (existing) {
        existing.daysWorked += 1;
        existing.totalLateMinutes += Number(a.late_minutes) || 0;
        existing.totalNetWage += Number(a.calculated_wage) || 0;
        existing.allPaid = existing.allPaid && Boolean(a.is_paid);
        existing.rows.push(a);
      } else {
        map.set(key, {
          key,
          monthKey,
          monthLabel: formatMonthLabel(monthKey),
          userId: a.user_id,
          userName: a.user_name || a.user_id,
          daysWorked: 1,
          totalLateMinutes: Number(a.late_minutes) || 0,
          totalNetWage: Number(a.calculated_wage) || 0,
          allPaid: Boolean(a.is_paid),
          rows: [a],
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  })();

  const unpaidAttendances = attendances.filter((a) => !a.is_paid);
  const unpaidAttIds = new Set(unpaidAttendances.map((a) => a.id));
  const unpaidSlipCoveredAttIds = new Set<string>();
  const unpaidSlipsTotal = payrollSlips.reduce((sum, s) => {
    const covered = (s.attendance_ids || []).filter((aid) => unpaidAttIds.has(aid));
    if (covered.length > 0) {
      covered.forEach((aid) => unpaidSlipCoveredAttIds.add(aid));
      return sum + (Number(s.net_payout) || 0);
    }
    return sum;
  }, 0);
  const unsubmittedUnpaidTotal = unpaidAttendances
    .filter((a) => !unpaidSlipCoveredAttIds.has(a.id))
    .reduce((acc, curr) => acc + curr.calculated_wage, 0);
  const totalUnpaidWages = unpaidSlipsTotal + unsubmittedUnpaidTotal;

  const approvedReadySlips = payrollSlips.filter(
    (s) =>
      s.approval_status === 'APPROVED_OWNER' &&
      (s.attendance_ids || []).some((aid) => unpaidAttIds.has(aid))
  );

  const handleSubmitAllForApproval = () => {
    const currentPeriod =
      monthFilter !== 'ALL'
        ? formatMonthLabel(monthFilter)
        : new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const result = mockDatabaseService.submitPayrollForApproval(
      currentPeriod,
      monthFilter !== 'ALL' ? { monthKey: monthFilter } : undefined
    );
    if (result.count === 0) {
      setNotification({
        type: 'error',
        message: 'Semua rekap absensi sudah diajukan atau sudah disetujui Owner.',
      });
      return;
    }
    setPayrollSlips(mockDatabaseService.getPayrollSlips());
    setNotification({
      type: 'success',
      message: `${result.count} pengajuan slip gaji (${currentPeriod}) dikirim ke Owner untuk di-Approve sebelum dicairkan.`,
    });
  };

  const handleSubmitSingleForApproval = (
    userId: string,
    userName: string,
    monthKey: string,
    monthLabel: string
  ) => {
    const result = mockDatabaseService.submitPayrollForApproval(monthLabel, {
      targetUserId: userId,
      monthKey,
    });
    if (result.count === 0) {
      setNotification({
        type: 'error',
        message: `Rekap gaji ${userName} (${monthLabel}) sudah diajukan atau sedang menunggu Owner.`,
      });
      return;
    }
    setPayrollSlips(mockDatabaseService.getPayrollSlips());
    setNotification({
      type: 'success',
      message: `Pengajuan gaji ${userName} (${monthLabel}) dikirim ke Owner. Setelah di-Approve Owner, Anda dapat langsung Generate & Bayar.`,
    });
  };

  const handleGeneratePayroll = () => {
    if (approvedReadySlips.length === 0) {
      setNotification({
        type: 'error',
        message: 'Belum ada slip gaji yang di-Approve Owner. Ajukan ke Owner terlebih dahulu.',
      });
      return;
    }

    const currentPeriod =
      monthFilter !== 'ALL'
        ? formatMonthLabel(monthFilter)
        : new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    const result = mockDatabaseService.generateAndPayPayroll(
      currentPeriod,
      currentUser,
      monthFilter !== 'ALL' ? { monthKey: monthFilter } : undefined
    );

    if (result.count === 0) {
      setNotification({
        type: 'error',
        message: 'Tidak ada slip gaji berstatus Approved Owner yang siap dibayar pada periode ini.',
      });
      return;
    }

    setAttendances(mockDatabaseService.getAttendances());
    setPayrollSlips(mockDatabaseService.getPayrollSlips());

    setNotification({
      type: 'success',
      message: `Penggajian ${currentPeriod} berhasil diproses untuk ${result.count} karyawan sebesar Rp ${result.totalPaid.toLocaleString(
        'id-ID'
      )} melalui Transfer Bank BRI dan dicatat ke Beban Gaji.`,
    });
  };

  const handleGenerateSinglePayroll = (
    userId: string,
    userName: string,
    monthKey: string,
    monthLabel: string
  ) => {
    const result = mockDatabaseService.generateAndPayPayroll(monthLabel, currentUser, {
      targetUserId: userId,
      monthKey,
    });
    if (result.count === 0) {
      setNotification({
        type: 'error',
        message: `Slip gaji ${userName} (${monthLabel}) belum di-Approve Owner atau sudah lunas.`,
      });
      return;
    }
    setAttendances(mockDatabaseService.getAttendances());
    setPayrollSlips(mockDatabaseService.getPayrollSlips());
    setNotification({
      type: 'success',
      message: `Slip gaji ${userName} (${monthLabel}) sebesar Rp ${result.totalPaid.toLocaleString(
        'id-ID'
      )} berhasil di-generate dan dibayar melalui Transfer Bank BRI.`,
    });
  };

  const handlePaySupplier = (purchase: PurchaseAndExpense) => {
    const ok = mockDatabaseService.paySupplierDebt(purchase.id, purchase.total_amount, currentUser);
    setPurchases(getCreditPurchases());
    setPaidPurchaseIds(getPaidPurchaseIds());
    if (!ok) {
      setNotification({
        type: 'error',
        message: `Faktur ${purchase.invoice_number} sudah berstatus LUNAS sebelumnya.`,
      });
      return;
    }
    setNotification({
      type: 'success',
      message: `Pelunasan utang faktur ${purchase.invoice_number} sebesar Rp ${purchase.total_amount.toLocaleString(
        'id-ID'
      )} ke ${purchase.supplier_name} melalui Bank BRI berhasil dicatat.`,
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

      <PopupAlertModal alert={notification} onClose={() => setNotification(null)} />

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
              <div className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-1 rounded-lg bg-lime-50 border border-lime-200 text-lime-900 text-[11px] font-semibold">
                <Calendar className="w-3.5 h-3.5 text-lime-700" />
                <span>Jadwal Cair Gaji (Owner): Setiap Tanggal {disbursementDay}</span>
              </div>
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
                    onClick={() => setIsPrintPayrollOpen(true)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak PDF</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleSubmitAllForApproval}
                disabled={unpaidAttendances.length === 0}
                className="px-4 py-2.5 rounded-lg font-semibold text-xs bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white shadow-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Ajukan ke Owner</span>
              </button>
              <button
                type="button"
                onClick={handleGeneratePayroll}
                disabled={approvedReadySlips.length === 0}
                className="px-5 py-2.5 rounded-lg font-semibold text-xs bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 disabled:opacity-40 text-white shadow-xs flex items-center gap-2 transition-all cursor-pointer disabled:cursor-not-allowed"
                title={
                  approvedReadySlips.length === 0
                    ? 'Menunggu Owner menyetujui (Approve) pengajuan gaji terlebih dahulu'
                    : 'Generate & bayar semua gaji yang sudah di-Approve Owner'
                }
              >
                <DollarSign className="w-4 h-4" />
                <span>Generate &amp; Bayar ({approvedReadySlips.length} Approved)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Monthly Accumulated Attendance & Payroll Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
                  Akumulasi Gaji &amp; Kehadiran Karyawan Per Bulan
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Klik tombol Detail di samping nama karyawan untuk melihat rincian absensi per hari.
                </p>
              </div>
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none"
              >
                <option value="ALL">Semua Bulan</option>
                {monthOptions.map((ym) => (
                  <option key={ym} value={ym}>
                    {formatMonthLabel(ym)}
                  </option>
                ))}
              </select>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-[11px] border-b border-slate-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3">Bulan / Periode</th>
                    <th className="p-3">Nama Karyawan</th>
                    <th className="p-3 text-center">Total Hari Kerja</th>
                    <th className="p-3 text-center">Total Terlambat</th>
                    <th className="p-3 text-right">Akumulasi Gaji Bersih</th>
                    <th className="p-3 text-center">Status Gaji</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {monthlyGroups.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400 font-sans">
                        Belum ada data absensi pada periode ini.
                      </td>
                    </tr>
                  ) : (
                    monthlyGroups.map((g) => {
                      const rowIds = new Set(g.rows.map((r) => r.id));
                      const matchingSlip = payrollSlips.find(
                        (s) =>
                          s.user_id === g.userId &&
                          (s.period === g.monthLabel ||
                            (s.attendance_ids || []).some((aid) => rowIds.has(aid)))
                      );
                      const effectiveNetWage = matchingSlip ? matchingSlip.net_payout : g.totalNetWage;
                      const hasOwnerAdjustment =
                        Boolean(matchingSlip) && matchingSlip!.net_payout !== g.totalNetWage;

                      return (
                      <tr key={g.key} className="hover:bg-white dark:hover:bg-zinc-900/40">
                        <td className="p-3 text-slate-600 font-sans font-semibold">{g.monthLabel}</td>
                        <td className="p-3 font-sans">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-zinc-200">{g.userName}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setDetailGroup({
                                  monthLabel: g.monthLabel,
                                  userName: g.userName,
                                  rows: [...g.rows].sort((a, b) => b.date.localeCompare(a.date)),
                                })
                              }
                              className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Detail</span>
                            </button>
                          </div>
                        </td>
                        <td className="p-3 text-center font-bold text-slate-800">{g.daysWorked} Hari</td>
                        <td className="p-3 text-center text-slate-500 font-sans">
                          {g.totalLateMinutes > 0 ? `${g.totalLateMinutes} Menit` : '-'}
                        </td>
                        <td className="p-3 text-right font-black text-blue-600 dark:text-emerald-400">
                          <div>Rp {effectiveNetWage.toLocaleString('id-ID')}</div>
                          {hasOwnerAdjustment && (
                            <div className="text-[9px] font-sans font-semibold text-amber-600">
                              Revisi Owner
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {(() => {
                            if (g.allPaid) {
                              return (
                                <span className="text-[9px] px-2 py-0.5 rounded font-bold uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300">
                                  LUNAS
                                </span>
                              );
                            }
                            if (matchingSlip?.approval_status === 'APPROVED_OWNER') {
                              return (
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="text-[9px] px-2 py-0.5 rounded font-bold uppercase bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300">
                                    Approved Owner
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleGenerateSinglePayroll(
                                        g.userId,
                                        g.userName,
                                        g.monthKey,
                                        g.monthLabel
                                      )
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-sans font-bold cursor-pointer"
                                  >
                                    Generate &amp; Bayar
                                  </button>
                                </div>
                              );
                            }
                            if (matchingSlip && matchingSlip.approval_status !== 'RETURNED_TO_ACCOUNTANT') {
                              return (
                                <span className="text-[9px] px-2 py-0.5 rounded font-bold uppercase bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300">
                                  Menunggu Approve Owner
                                </span>
                              );
                            }
                            return (
                              <div className="inline-flex items-center gap-1.5">
                                <span className="text-[9px] px-2 py-0.5 rounded font-bold uppercase bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-slate-200 dark:border-zinc-700">
                                  {matchingSlip?.approval_status === 'RETURNED_TO_ACCOUNTANT'
                                    ? 'Revisi Owner'
                                    : 'Belum Diajukan'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSubmitSingleForApproval(
                                      g.userId,
                                      g.userName,
                                      g.monthKey,
                                      g.monthLabel
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-sans font-bold cursor-pointer"
                                >
                                  {matchingSlip?.approval_status === 'RETURNED_TO_ACCOUNTANT'
                                    ? 'Ajukan Ulang'
                                    : 'Ajukan ke Owner'}
                                </button>
                              </div>
                            );
                          })()}
                        </td>
                      </tr>
                      );
                    })
                  )}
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
              Daftar Faktur Pembelian Tempo / Utang Pemasok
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
                          {Boolean(p.is_paid) || paidPurchaseIds.has(p.id) ? (
                            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              LUNAS
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handlePaySupplier(p)}
                              className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-xs font-semibold text-white shadow-xs transition-colors cursor-pointer"
                            >
                              Lunasi via Bank
                            </button>
                          )}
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
              Pelunasan Piutang Dapur MBG / Faktur Tempo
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
                                      message: `Tagihan ${s.customer_name} (${s.receipt_number}) sebesar Rp ${s.grand_total.toLocaleString('id-ID')} sudah dilunasi melalui Bank BRI.`,
                                    });
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-sans font-semibold cursor-pointer"
                                >
                                  Lunasi Bank BRI
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    mockDatabaseService.settleCustomerReceivable(s.id, 'CASH', currentUser);
                                    setSales(mockDatabaseService.getSales());
                                    setNotification({
                                      type: 'success',
                                      message: `Tagihan ${s.customer_name} (${s.receipt_number}) sebesar Rp ${s.grand_total.toLocaleString('id-ID')} sudah dilunasi secara Tunai.`,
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
              Tindak Lanjut Keluhan &amp; Returan Pengiriman (5-104)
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
                      <div className="text-[11px] text-slate-400">
                        Dilaporkan oleh <strong className="text-slate-600">{c.reported_by}</strong> &bull;{' '}
                        {new Date(c.reported_at).toLocaleString('id-ID')}
                      </div>

                      {c.photo_url && (
                        <div className="pt-1">
                          <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">Foto Bukti Returan:</div>
                          <button
                            type="button"
                            onClick={() => setPreviewComplaintPhoto(c.photo_url || null)}
                            className="inline-block rounded-lg overflow-hidden border border-slate-300 hover:border-lime-500 cursor-pointer"
                            title="Klik untuk perbesar foto returan"
                          >
                            <img src={c.photo_url} alt="Foto Returan" className="h-24 w-32 object-cover" />
                          </button>
                        </div>
                      )}

                      {c.status === 'OPEN' && c.resolution_note && (
                        <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 text-[11px] text-blue-800">
                          <strong>Tindak Lanjut Admin:</strong> {c.resolution_note}
                        </div>
                      )}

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

          {previewComplaintPhoto &&
            createPortal(
              <div
                className="fixed inset-0 z-120 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
                onClick={() => setPreviewComplaintPhoto(null)}
              >
                <div
                  className="bg-white rounded-2xl p-4 max-w-2xl w-full shadow-2xl space-y-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-sm text-slate-900">Foto Bukti Returan Lapangan</h4>
                    <button
                      type="button"
                      onClick={() => setPreviewComplaintPhoto(null)}
                      className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <img
                    src={previewComplaintPhoto}
                    alt="Foto Returan"
                    className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>
              </div>,
              document.body
            )}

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
      {/* Modal Detail Absensi Harian Karyawan */}
      {detailGroup && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailGroup(null)}
        >
          <div
            className="w-full max-w-3xl rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100">
                  Detail Absensi Harian &bull; {detailGroup.userName}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Periode: {detailGroup.monthLabel} ({detailGroup.rows.length} hari kerja)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailGroup(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-50 text-slate-600 text-[11px] border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="p-2.5">Tanggal</th>
                    <th className="p-2.5">Shift</th>
                    <th className="p-2.5">Clock-In</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Terlambat</th>
                    <th className="p-2.5 text-right">Upah Bersih</th>
                    <th className="p-2.5 text-center">Status Gaji</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detailGroup.rows.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="p-2.5 text-slate-600">{a.date}</td>
                      <td className="p-2.5 text-slate-500 font-sans">{a.shift_name}</td>
                      <td className="p-2.5 text-slate-800">{a.clock_in_time}</td>
                      <td className="p-2.5">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                            a.status === 'PRESENT'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-rose-100 text-rose-800 border border-rose-300'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="p-2.5 text-slate-500 font-sans">
                        {a.late_minutes > 0 ? `${a.late_minutes} Menit` : '-'}
                      </td>
                      <td className="p-2.5 text-right font-bold text-slate-900">
                        Rp {a.calculated_wage.toLocaleString('id-ID')}
                      </td>
                      <td className="p-2.5 text-center">
                        <span
                          className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                            a.is_paid
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}
                        >
                          {a.is_paid ? 'LUNAS' : 'BELUM CAIR'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pratinjau & Cetak PDF Rekap Gaji A4 */}
      {isPrintPayrollOpen &&
        typeof document !== 'undefined' &&
        (() => {
          const printableSlips =
            monthFilter === 'ALL'
              ? payrollSlips
              : payrollSlips.filter((s) => s.period === formatMonthLabel(monthFilter));
          const sumBase = printableSlips.reduce((acc, s) => acc + (Number(s.base_wages) || 0), 0);
          const sumDed = printableSlips.reduce((acc, s) => acc + (Number(s.deductions) || 0), 0);
          const sumNet = printableSlips.reduce((acc, s) => acc + (Number(s.net_payout) || 0), 0);
          const periodTitle =
            monthFilter === 'ALL' ? 'Semua Periode' : formatMonthLabel(monthFilter);

          const accountantSigner =
            usersList.find((u) => u.role === 'accountant') || currentUser;
          const ownerSigner = usersList.find((u) => u.role === 'owner');

          const printablePayrollSheet = (
            <div className="text-slate-900 bg-white font-sans text-[11px] leading-relaxed space-y-5">
              {/* Kop Perusahaan */}
              <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                <div className="flex items-center gap-3">
                  <img
                    src="/app-logo.svg"
                    alt="Logo SCS"
                    className="w-12 h-12 rounded-xl object-contain"
                  />
                  <div>
                    <h1 className="text-base font-black tracking-tight text-slate-900">
                      PT. SURYA CERAH SEMESTA
                    </h1>
                    <p className="text-[10px] text-slate-600">
                      Jl. Pemuda No. 83, Kutabanjarnegara, Kec. Banjarnegara, Kab. Banjarnegara 53411
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-black uppercase tracking-wider text-slate-900">
                    REKAPITULASI PENGGAJIAN KARYAWAN
                  </div>
                  <div className="text-[10px] text-slate-600 mt-0.5">
                    Periode: <strong>{periodTitle}</strong>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Dicetak: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </div>
                </div>
              </div>

              {/* Ringkasan */}
              <div className="grid grid-cols-4 gap-3">
                <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
                  <div className="text-[9px] font-bold uppercase text-slate-500">Jumlah Slip</div>
                  <div className="text-sm font-black text-slate-900 mt-0.5">{printableSlips.length} Karyawan</div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
                  <div className="text-[9px] font-bold uppercase text-slate-500">Total Gaji Pokok</div>
                  <div className="text-sm font-black font-mono text-slate-900 mt-0.5">
                    Rp {sumBase.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-300 bg-slate-50">
                  <div className="text-[9px] font-bold uppercase text-slate-500">Total Potongan</div>
                  <div className="text-sm font-black font-mono text-rose-700 mt-0.5">
                    - Rp {sumDed.toLocaleString('id-ID')}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-slate-900 bg-slate-900 text-white">
                  <div className="text-[9px] font-bold uppercase text-slate-300">Total Take Home Pay</div>
                  <div className="text-sm font-black font-mono mt-0.5">
                    Rp {sumNet.toLocaleString('id-ID')}
                  </div>
                </div>
              </div>

              {/* Tabel Rincian */}
              <table className="w-full border-collapse border border-slate-300 text-[10px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold uppercase">
                    <th className="border border-slate-300 p-2 text-center w-8">No</th>
                    <th className="border border-slate-300 p-2 text-left">Nama &amp; Jabatan</th>
                    <th className="border border-slate-300 p-2 text-left">Periode</th>
                    <th className="border border-slate-300 p-2 text-center">Hadir</th>
                    <th className="border border-slate-300 p-2 text-center">Telat</th>
                    <th className="border border-slate-300 p-2 text-right">Gaji Pokok</th>
                    <th className="border border-slate-300 p-2 text-right">Potongan</th>
                    <th className="border border-slate-300 p-2 text-right">Gaji Bersih</th>
                    <th className="border border-slate-300 p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {printableSlips.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="border border-slate-300 p-4 text-center text-slate-500">
                        Belum ada slip gaji untuk periode ini.
                      </td>
                    </tr>
                  ) : (
                    printableSlips.map((s, idx) => (
                      <tr key={s.id}>
                        <td className="border border-slate-300 p-2 text-center">{idx + 1}</td>
                        <td className="border border-slate-300 p-2">
                          <div className="font-bold text-slate-900">{s.user_name}</div>
                          <div className="text-[9px] uppercase text-slate-500">{s.role}</div>
                        </td>
                        <td className="border border-slate-300 p-2">{s.period}</td>
                        <td className="border border-slate-300 p-2 text-center font-semibold">
                          {s.total_days_worked} Hari
                        </td>
                        <td className="border border-slate-300 p-2 text-center">
                          {s.total_late_minutes > 0 ? `${s.total_late_minutes} mnt` : '-'}
                        </td>
                        <td className="border border-slate-300 p-2 text-right font-mono">
                          Rp {s.base_wages.toLocaleString('id-ID')}
                        </td>
                        <td className="border border-slate-300 p-2 text-right font-mono text-rose-700">
                          {s.deductions > 0 ? `- Rp ${s.deductions.toLocaleString('id-ID')}` : '-'}
                        </td>
                        <td className="border border-slate-300 p-2 text-right font-mono font-bold text-slate-900">
                          Rp {s.net_payout.toLocaleString('id-ID')}
                        </td>
                        <td className="border border-slate-300 p-2 text-center text-[9px] font-bold uppercase">
                          {s.approval_status === 'APPROVED_OWNER'
                            ? 'DISETUJUI'
                            : s.approval_status === 'RETURNED_TO_ACCOUNTANT'
                              ? 'REVISI'
                              : 'MENUNGGU'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {printableSlips.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 font-bold">
                      <td colSpan={5} className="border border-slate-300 p-2 text-right uppercase">
                        Total Keseluruhan
                      </td>
                      <td className="border border-slate-300 p-2 text-right font-mono">
                        Rp {sumBase.toLocaleString('id-ID')}
                      </td>
                      <td className="border border-slate-300 p-2 text-right font-mono text-rose-700">
                        - Rp {sumDed.toLocaleString('id-ID')}
                      </td>
                      <td className="border border-slate-300 p-2 text-right font-mono text-slate-900">
                        Rp {sumNet.toLocaleString('id-ID')}
                      </td>
                      <td className="border border-slate-300 p-2" />
                    </tr>
                  </tfoot>
                )}
              </table>

              {/* Tanda Tangan */}
              <div className="grid grid-cols-2 gap-8 pt-6 text-center text-[10px]">
                <div className="flex flex-col items-center justify-between min-h-[135px]">
                  <div className="text-slate-500">Dibuat Oleh (Bagian Keuangan / Akuntan),</div>
                  <div className="h-20 flex items-center justify-center my-1">
                    {accountantSigner?.signature_url && (
                      <img
                        src={accountantSigner.signature_url}
                        alt={`TTD ${accountantSigner.name}`}
                        className="max-h-20 max-w-[190px] object-contain mix-blend-multiply"
                      />
                    )}
                  </div>
                  <div>
                    <div className="font-bold underline text-slate-900">
                      {accountantSigner?.name || currentUser.name}
                    </div>
                    <div className="text-slate-500">Akuntan PT. Surya Cerah Semesta</div>
                  </div>
                </div>
                <div className="flex flex-col items-center justify-between min-h-[135px]">
                  <div>
                    <div className="text-slate-500">
                      Banjarnegara, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </div>
                    <div className="text-slate-500">Disetujui Oleh (Owner / Pimpinan),</div>
                  </div>
                  <div className="h-20 flex items-center justify-center my-1">
                    {ownerSigner?.signature_url && (
                      <img
                        src={ownerSigner.signature_url}
                        alt={`TTD ${ownerSigner.name}`}
                        className="max-h-20 max-w-[190px] object-contain mix-blend-multiply"
                      />
                    )}
                  </div>
                  <div>
                    <div className="font-bold underline text-slate-900">
                      {ownerSigner?.name || 'Denny Yulloh'}
                    </div>
                    <div className="text-slate-500">Owner PT. Surya Cerah Semesta</div>
                  </div>
                </div>
              </div>
            </div>
          );

          return createPortal(
            <>
              <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 print:hidden">
                <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
                  <div className="shrink-0 p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-lime-400 text-lime-950 font-black flex items-center justify-center text-xs shrink-0">
                        PDF
                      </div>
                      <div>
                        <div className="text-sm font-bold">Pratinjau Cetak Rekap Gaji (A4)</div>
                        <div className="text-[11px] text-slate-400">Periode: {periodTitle}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Cetak / Simpan PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPrintPayrollOpen(false)}
                        className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100">
                    <div className="a4-paper-preview bg-white border border-slate-300 shadow-sm p-6 sm:p-10 mx-auto max-w-[820px]">
                      {printablePayrollSheet}
                    </div>
                  </div>
                </div>
              </div>
              <div id="print-sheet-portal">{printablePayrollSheet}</div>
            </>,
            document.body
          );
        })()}
    </div>
  );
};
