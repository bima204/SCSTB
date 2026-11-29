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
} from 'lucide-react';
import { mockDatabaseService } from '../../services/mockDatabaseService';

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
            Selamat Datang, Hendra Gunawan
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
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5 flex items-center gap-0.5">
                <span>+34.5%</span>
                <span className="text-slate-400 font-normal">vs bulan lalu</span>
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
              <div className="text-[10px] text-emerald-600 font-bold mt-0.5 flex items-center gap-0.5">
                <span>+12.01%</span>
                <span className="text-slate-400 font-normal">terposting GL</span>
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

          {/* Monetra Bar Chart Visualization with Highlighted Active Month */}
          <div className="pt-6">
            <div className="h-44 flex items-end justify-between gap-2 sm:gap-3 px-2">
              {[
                { month: 'Jan', val: 35 },
                { month: 'Feb', val: 50 },
                { month: 'Mar', val: 40 },
                { month: 'Apr', val: 65 },
                { month: 'Mei', val: 55 },
                { month: 'Jun', val: 45 },
                { month: 'Jul', val: 75 },
                { month: 'Agu', val: 60 },
                { month: 'Sep', val: 70 },
                { month: 'Okt', val: 85 },
                { month: 'Nov', val: 100, active: true, amount: 'Rp 45.890.000' },
                { month: 'Des', val: 30 },
              ].map((b, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
                  {b.active && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white shadow-xs font-mono">
                      {b.amount}
                    </span>
                  )}
                  <div
                    style={{ height: `${b.val}%` }}
                    className={`w-full max-w-[28px] rounded-lg transition-all duration-300 ${
                      b.active
                        ? 'bg-lime-400 shadow-md shadow-lime-400/30'
                        : 'bg-slate-100 group-hover:bg-slate-200'
                    }`}
                  />
                  <span className={`text-[10px] font-bold ${b.active ? 'text-slate-900' : 'text-slate-400'}`}>
                    {b.month}
                  </span>
                </div>
              ))}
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
    </div>
  );
};
