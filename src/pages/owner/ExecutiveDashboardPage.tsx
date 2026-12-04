import React, { useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  Package,
  Clock,
  Briefcase,
  AlertCircle,
  FileText,
  Calendar,
  CheckCircle2,
  Building2,
  CreditCard,
  Layers,
  Eye,
  X,
} from 'lucide-react';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RupiahInput } from '../../components/common/RupiahInput';
import { PopupAlertModal, PopupAlertState } from '../../components/common/PopupAlertModal';

export const ExecutiveDashboardPage: React.FC = () => {
  const [profitFilter, setProfitFilter] = useState<'APPROVED_ONLY' | 'INCLUDE_PENDING'>('APPROVED_ONLY');
  const [selectedPeriod] = useState<string>('01.01.2026 - Hari Ini');

  const journals = mockDatabaseService.getJournals();
  const products = mockDatabaseService.getProducts();
  const attendances = mockDatabaseService.getAttendances();
  const sales = mockDatabaseService.getSales();
  const allUsers = mockDatabaseService.getUsers();
  const ownerUser = allUsers.find((u) => u.role === 'owner') || allUsers[0];
  const users = allUsers.filter((u) => u.role !== 'owner');
  const [payrollSlips, setPayrollSlips] = useState(() => mockDatabaseService.getPayrollSlips());
  const [editingSlipId, setEditingSlipId] = useState<string | null>(null);
  const [editBaseWages, setEditBaseWages] = useState<number>(0);
  const [editDeductions, setEditDeductions] = useState<number>(0);
  const [editOwnerNote, setEditOwnerNote] = useState<string>('');
  const [payrollFeedback, setPayrollFeedback] = useState<string | null>(null);
  const [disbursementDay, setDisbursementDay] = useState<number>(() =>
    mockDatabaseService.getPayrollDisbursementDay()
  );
  const [popupAlert, setPopupAlert] = useState<PopupAlertState | null>(null);
  const [detailUser, setDetailUser] = useState<{
    name: string;
    rows: typeof attendances;
  } | null>(null);

  // Filter journals for calculation
  const targetJournals = journals.filter((j) => {
    if (profitFilter === 'APPROVED_ONLY') return j.status === 'APPROVED';
    return j.status === 'APPROVED' || j.status === 'PENDING';
  });

  // Calculate balances per Account Code
  const balances: Record<string, { debit: number; credit: number }> = {};
  for (const j of targetJournals) {
    if (!balances[j.account_code]) balances[j.account_code] = { debit: 0, credit: 0 };
    balances[j.account_code].debit += j.debit;
    balances[j.account_code].credit += j.credit;
  }

  // Key KPI values
  const totalRev = balances['4-101'] ? balances['4-101'].credit : 0;
  const totalCogs = balances['5-101'] ? balances['5-101'].debit : 0;
  const grossProfit = totalRev - totalCogs;
  const expenses =
    (balances['5-102']?.debit || 0) +
    (balances['5-103']?.debit || 0) +
    (balances['5-104']?.debit || 0);
  const netProfit = grossProfit - expenses;

  // Liquid Cash & Bank: 1-101 (Kas Laci) + 1-102 (Bank)
  const cashOnHand = balances['1-101'] ? balances['1-101'].debit - balances['1-101'].credit : 0;
  const cashInBank = balances['1-102'] ? balances['1-102'].debit - balances['1-102'].credit : 0;
  const totalLiquidCash = Math.max(0, cashOnHand + cashInBank);

  // Supplier Debt: 2-101
  const supplierDebt = balances['2-101'] ? balances['2-101'].credit - balances['2-101'].debit : 0;

  const totalInventoryValuation = products.reduce(
    (acc, curr) => acc + curr.current_stock * curr.cost_price,
    0
  );

  const todayStr = new Date().toISOString().split('T')[0];
  const todayAttendances = attendances.filter((a) => a.date === todayStr);

  const [selectedPhotoModal, setSelectedPhotoModal] = useState<{
    userName: string;
    photoUrl: string;
    time: string;
    status: string;
  } | null>(null);

  return (
    <div className="space-y-6 text-slate-900 pb-10">
      {/* 1. Header Greeting matching Monetra reference: "Good morning, Oripio" */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Selamat Datang, Denny Yulloh
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            Pantau arus kas, kinerja penjualan, stok gudang, dan keuangan SCS Banjarnegara secara real-time.
          </p>
        </div>
      </div>

      {/* 2. Top Monetra Layout: Left Wallet Card (4 Cols), Right 4 KPI Grid (8 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column (4 Cols): Smart Wallet Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 tracking-tight">Kas &amp; Bank Likuid</span>
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-lime-400 text-lime-950 shadow-2xs">
                Real-Time
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Total saldo kas operasional &amp; rekening bank</p>

            <div className="mt-5">
              <div className="text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                Rp {totalLiquidCash.toLocaleString('id-ID')}
              </div>
              <p className="text-[11px] text-slate-400 mt-1 font-medium">Kas Laci + Saldo Bank Toko</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-6 pt-4 border-t border-slate-100 text-center">
            <div className="p-2 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-xs font-bold text-slate-800">Kas Laci</div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5 font-bold">
                Rp {cashOnHand.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-2 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-xs font-bold text-slate-800">Bank SCS</div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5 font-bold">
                Rp {cashInBank.toLocaleString('id-ID')}
              </div>
            </div>
            <div className="p-2 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="text-xs font-bold text-slate-800">Status</div>
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5">Likuid</div>
            </div>
          </div>
        </div>

        {/* Right Column (8 Cols): 4 Metrics Grid (Current Balance, Savings, Income, Expenses) */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Pendapatan */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Total Pendapatan</span>
              <div className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                <TrendingUp className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-lg font-black text-slate-900 tabular-nums">
                Rp {totalRev.toLocaleString('id-ID')}
              </div>
              <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                Terposting GL ({targetJournals.length} entri)
              </div>
            </div>
          </div>

          {/* Card 2: Laba Bersih */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Estimasi Laba Bersih</span>
              <div className="w-7 h-7 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center">
                <DollarSign className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-lg font-black text-slate-900 tabular-nums">
                Rp {netProfit.toLocaleString('id-ID')}
              </div>
              <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                Real-time Laba Bersih GL
              </div>
            </div>
          </div>

          {/* Card 3: Valuasi Persediaan */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Valuasi Persediaan</span>
              <div className="w-7 h-7 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                <Package className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-lg font-black text-slate-900 tabular-nums">
                Rp {totalInventoryValuation.toLocaleString('id-ID')}
              </div>
              <div className="text-[10px] text-slate-400 font-medium mt-0.5">
                {products.length} SKU Gudang
              </div>
            </div>
          </div>

          {/* Card 4: Hutang Usaha */}
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">Hutang Usaha (AP)</span>
              <div className="w-7 h-7 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
                <CreditCard className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-lg font-black text-slate-900 tabular-nums">
                Rp {supplierDebt.toLocaleString('id-ID')}
              </div>
              <div className="text-[10px] text-rose-500 font-bold mt-0.5">
                Tempo Supplier
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Row: Left Cash Flow Chart mockup, Right Quick Actions & Presensi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Cash Flow Chart Card matching Monetra's large bar chart */}
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Arus Kas Bulanan (Cash Flow)</div>
              <div className="text-2xl font-black text-slate-900 mt-1">
                Rp {(totalRev - expenses).toLocaleString('id-ID')}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                Tahun 2026
              </span>
            </div>
          </div>

          {/* Cash Flow Bar Chart from Real GL Journals */}
          <div className="pt-6">
            <div className="h-44 flex items-end justify-between gap-2 sm:gap-3 px-2">
              {(() => {
                const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
                const currentMonthIdx = new Date().getMonth();
                const monthlyTotals = monthNames.map((_, mIdx) => {
                  const monthRev = targetJournals
                    .filter((j) => j.account_code === '4-101' && new Date(j.transaction_date).getMonth() === mIdx)
                    .reduce((sum, j) => sum + Number(j.credit || 0), 0);
                  const monthExp = targetJournals
                    .filter((j) => j.account_code.startsWith('5-') && new Date(j.transaction_date).getMonth() === mIdx)
                    .reduce((sum, j) => sum + Number(j.debit || 0), 0);
                  return Math.max(0, monthRev - monthExp);
                });
                const maxVal = Math.max(...monthlyTotals, 1);

                return monthNames.map((month, idx) => {
                  const amount = monthlyTotals[idx];
                  const isActive = idx === currentMonthIdx;
                  const heightPct = amount > 0 ? Math.max(15, Math.round((amount / maxVal) * 100)) : 8;
                  return (
                    <div key={month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                      {isActive && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white shadow-xs font-mono whitespace-nowrap">
                          Rp {amount.toLocaleString('id-ID')}
                        </span>
                      )}
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={`w-full max-w-[28px] rounded-lg transition-all duration-300 ${
                          isActive
                            ? 'bg-lime-400 shadow-md shadow-lime-400/30'
                            : 'bg-slate-100 group-hover:bg-slate-200'
                        }`}
                      />
                      <span className={`text-[10px] font-bold ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>
                        {month}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>

        {/* Right: Quick Action & Live Attendance */}
        <div className="lg:col-span-4 space-y-5">
          {/* Quick Staff Attendance Box */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Presensi Shift Hari Ini
              </span>
              <span className="text-xs font-bold text-slate-500 font-mono">
                {todayAttendances.length}/{users.length} Hadir
              </span>
            </div>

            <div className="space-y-2.5">
              {users.map((u) => {
                const todayAtt = todayAttendances.find((a) => a.user_id === u.id);
                return (
                  <div
                    key={u.id}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-slate-800">{u.name}</span>
                      <span className="text-[10px] text-slate-400 block capitalize">{u.role}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {todayAtt?.photo_in_url && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPhotoModal({
                              userName: u.name,
                              photoUrl: todayAtt.photo_in_url,
                              time: todayAtt.clock_in_time,
                              status: todayAtt.status,
                            })
                          }
                          className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold border border-slate-200 cursor-pointer"
                          title="Lihat Foto Selfie Kehadiran"
                        >
                          Lihat Foto
                        </button>
                      )}
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono ${
                          todayAtt
                            ? 'bg-lime-100 text-lime-900 border border-lime-300'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {todayAtt ? todayAtt.status : 'BELUM MASUK'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Khusus Modul Owner: Kalkulasi Gaji & Potongan Absensi + Approval Penggajian dari Akuntan */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-lime-600" />
              <span>Rekap Gaji, Potongan Absen &amp; Persetujuan Payroll (Khusus Owner)</span>
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Pantau kalkulasi gaji kotor, potongan keterlambatan absensi, serta edit, setujui, atau kembalikan slip gaji ke Akuntan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <Calendar className="w-3.5 h-3.5 text-lime-600" />
              <span className="font-semibold text-slate-700">Tanggal Cair Gaji:</span>
              <select
                value={disbursementDay}
                onChange={(e) => setDisbursementDay(Number(e.target.value))}
                className="px-2 py-1 rounded-lg bg-white border border-slate-200 font-bold text-slate-900"
              >
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    Tgl {d}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  mockDatabaseService.setPayrollDisbursementDay(disbursementDay);
                  setPopupAlert({
                    type: 'success',
                    title: 'Tanggal Cair Gaji Disimpan!',
                    message: `Jadwal pencairan gaji bulanan ditetapkan setiap tanggal ${disbursementDay}. Akuntan dapat melihat jadwal ini pada menu Penggajian.`,
                  });
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] cursor-pointer"
              >
                Simpan
              </button>
            </div>
            {payrollFeedback && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                {payrollFeedback}
              </span>
            )}
          </div>
        </div>

        {/* Live Kalkulasi Gaji & Potongan Absen per Karyawan */}
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="p-3">Karyawan</th>
                <th className="p-3 text-right">Upah / Hari</th>
                <th className="p-3 text-center">Hadir</th>
                <th className="p-3 text-center">Terlambat</th>
                <th className="p-3 text-right">Gaji Kotor</th>
                <th className="p-3 text-right">Potongan Absen</th>
                <th className="p-3 text-right">Estimasi Bersih</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const userAtts = attendances.filter((a) => a.user_id === u.id && !a.is_paid);
                const daysWorked = userAtts.length;
                const totalLateMins = userAtts.reduce((s, a) => s + (a.late_minutes || 0), 0);
                const gross = daysWorked * (u.daily_wage || 0);
                const net = userAtts.reduce((s, a) => s + (a.calculated_wage || 0), 0);
                const cut = Math.max(0, gross - net);
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{u.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setDetailUser({
                              name: u.name,
                              rows: attendances
                                .filter((a) => a.user_id === u.id)
                                .sort((a, b) => b.date.localeCompare(a.date)),
                            })
                          }
                          className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Detail</span>
                        </button>
                      </div>
                      <div className="text-[10px] text-slate-400 uppercase">{u.role} &bull; Denda Rp {(u.late_penalty_hourly || 0).toLocaleString('id-ID')}/jam</div>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-slate-700">
                      Rp {(u.daily_wage || 0).toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-center font-bold tabular-nums">{daysWorked} hr</td>
                    <td className="p-3 text-center font-mono text-rose-600 tabular-nums">
                      {totalLateMins > 0 ? `${totalLateMins} mnt` : '-'}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums text-slate-800">
                      Rp {gross.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold text-rose-600">
                      - Rp {cut.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums font-black text-slate-900">
                      Rp {net.toLocaleString('id-ID')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Daftar Slip Gaji dari Akuntan untuk Diedit / Di-Approve / Dikembalikan */}
        <div className="space-y-3 pt-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Pengajuan Slip Gaji dari Akuntan ({payrollSlips.length})
          </h4>
          {payrollSlips.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
              Belum ada pengajuan slip gaji dari Akuntan. Data kalkulasi di atas akan masuk ke sini setelah Akuntan memproses Payroll.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {payrollSlips.map((slip) => {
                const isEditing = editingSlipId === slip.id;
                const previewNet = Math.max(0, editBaseWages - editDeductions);
                return (
                  <div key={slip.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                      <div>
                        <div className="font-bold text-sm text-slate-900">{slip.user_name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {slip.period} &bull; {slip.total_days_worked} hari kerja &bull; Telat {slip.total_late_minutes} mnt
                        </div>
                      </div>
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
                            ? 'Dikembalikan ke Akuntan'
                            : 'Menunggu Owner'}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2.5 bg-white p-3 rounded-xl border border-slate-200">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 mb-1">Gaji Pokok (Rp):</label>
                            <RupiahInput
                              value={editBaseWages}
                              onChange={setEditBaseWages}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-xs font-bold text-right"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-rose-600 mb-1">Potongan Absen (Rp):</label>
                            <RupiahInput
                              value={editDeductions}
                              onChange={setEditDeductions}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 font-mono text-xs font-bold text-rose-700 text-right"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-600 mb-1">Catatan Owner untuk Akuntan:</label>
                          <input
                            type="text"
                            value={editOwnerNote}
                            onChange={(e) => setEditOwnerNote(e.target.value)}
                            placeholder="Opsional: alasan koreksi / revisi..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                          />
                        </div>
                        <div className="flex items-center justify-between pt-1 font-bold text-slate-900">
                          <span>Gaji Bersih Baru:</span>
                          <span className="font-mono text-sm">Rp {previewNet.toLocaleString('id-ID')}</span>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              mockDatabaseService.updatePayrollSlipByOwner(slip.id, {
                                base_wages: editBaseWages,
                                deductions: editDeductions,
                                approval_status: 'APPROVED_OWNER',
                                owner_note: editOwnerNote.trim() || undefined,
                                ownerName: ownerUser?.name || 'Owner',
                              });
                              setPayrollSlips(mockDatabaseService.getPayrollSlips());
                              setEditingSlipId(null);
                              setPayrollFeedback(`Slip gaji ${slip.user_name} diperbarui & disetujui.`);
                            }}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                          >
                            Simpan &amp; Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              mockDatabaseService.updatePayrollSlipByOwner(slip.id, {
                                base_wages: editBaseWages,
                                deductions: editDeductions,
                                approval_status: 'RETURNED_TO_ACCOUNTANT',
                                owner_note: editOwnerNote.trim() || 'Perlu revisi perhitungan oleh Akuntan',
                                ownerName: ownerUser?.name || 'Owner',
                              });
                              setPayrollSlips(mockDatabaseService.getPayrollSlips());
                              setEditingSlipId(null);
                              setPayrollFeedback(`Slip gaji ${slip.user_name} dikembalikan ke Akuntan.`);
                            }}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                          >
                            Kembalikan ke Akuntan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSlipId(null)}
                            className="py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-slate-600 font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-1 font-mono text-[11px]">
                          <div className="flex justify-between text-slate-600">
                            <span>Gaji Pokok ({slip.total_days_worked} hari):</span>
                            <span className="font-semibold text-slate-900">Rp {slip.base_wages.toLocaleString('id-ID')}</span>
                          </div>
                          <div className="flex justify-between text-rose-600">
                            <span>Potongan Absen / Telat:</span>
                            <span className="font-bold">- Rp {slip.deductions.toLocaleString('id-ID')}</span>
                          </div>
                          <div className="flex justify-between pt-1.5 border-t border-slate-200 text-xs font-black text-slate-900">
                            <span>Total Diterima:</span>
                            <span>Rp {slip.net_payout.toLocaleString('id-ID')}</span>
                          </div>
                        </div>

                        {slip.owner_note && (
                          <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-900">
                            <strong>Catatan Owner:</strong> {slip.owner_note}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2 pt-1">
                          {slip.approval_status === 'APPROVED_OWNER' ? (
                            <button
                              type="button"
                              disabled
                              className="px-3 py-1.5 rounded-lg bg-emerald-100 border border-emerald-300 text-emerald-800 font-bold inline-flex items-center gap-1 cursor-default"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Approved</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSlipId(slip.id);
                                  setEditBaseWages(slip.base_wages);
                                  setEditDeductions(slip.deductions);
                                  setEditOwnerNote(slip.owner_note || '');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-bold cursor-pointer"
                              >
                                Edit Gaji / Potongan
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  mockDatabaseService.updatePayrollSlipByOwner(slip.id, {
                                    base_wages: slip.base_wages,
                                    deductions: slip.deductions,
                                    approval_status: 'APPROVED_OWNER',
                                    owner_note: slip.owner_note,
                                    ownerName: ownerUser?.name || 'Owner',
                                  });
                                  setPayrollSlips(mockDatabaseService.getPayrollSlips());
                                  setPayrollFeedback(`Slip gaji ${slip.user_name} disetujui.`);
                                }}
                                className="px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                              {slip.approval_status !== 'RETURNED_TO_ACCOUNTANT' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    mockDatabaseService.updatePayrollSlipByOwner(slip.id, {
                                      base_wages: slip.base_wages,
                                      deductions: slip.deductions,
                                      approval_status: 'RETURNED_TO_ACCOUNTANT',
                                      owner_note:
                                        slip.owner_note || 'Dikembalikan oleh Owner untuk ditinjau Akuntan',
                                      ownerName: ownerUser?.name || 'Owner',
                                    });
                                    setPayrollSlips(mockDatabaseService.getPayrollSlips());
                                    setPayrollFeedback(`Slip gaji ${slip.user_name} dikembalikan ke Akuntan.`);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer"
                                >
                                  Kembalikan ke Akuntan
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal Khusus Owner: Tinjau Foto Selfie Kehadiran */}
      {selectedPhotoModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Foto Selfie Kehadiran Real-Time
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  {selectedPhotoModal.userName} &bull; {selectedPhotoModal.time} WIB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPhotoModal(null)}
                className="text-slate-400 hover:text-slate-700 text-base font-bold"
              >
                &times;
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 flex items-center justify-center">
              <img
                src={selectedPhotoModal.photoUrl}
                alt="Foto Selfie Kehadiran"
                className="w-full h-auto max-h-72 object-cover"
              />
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <span className="px-2.5 py-1 rounded-full bg-lime-100 text-lime-900 font-bold border border-lime-300">
                Status: {selectedPhotoModal.status}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPhotoModal(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Detail Absensi Harian Karyawan (Owner) */}
      {detailUser && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDetailUser(null)}
        >
          <div
            className="w-full max-w-3xl rounded-3xl bg-white border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Detail Absensi Harian &bull; {detailUser.name}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Total {detailUser.rows.length} catatan kehadiran
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailUser(null)}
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
                    <th className="p-2.5">Clock-In</th>
                    <th className="p-2.5">Status</th>
                    <th className="p-2.5">Terlambat</th>
                    <th className="p-2.5 text-right">Upah Bersih</th>
                    <th className="p-2.5 text-center">Status Gaji</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {detailUser.rows.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="p-2.5 text-slate-600">{a.date}</td>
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

      <PopupAlertModal alert={popupAlert} onClose={() => setPopupAlert(null)} />
    </div>
  );
};
