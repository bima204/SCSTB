import React from 'react';
import {
  Store,
  DollarSign,
  TrendingUp,
  Receipt,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { User } from '../../types/accounting';
import { ActivePage } from '../../components/layout/AppSidebar';

interface CashierDashboardPageProps {
  currentUser: User;
  onNavigate: (page: ActivePage) => void;
}

export const CashierDashboardPage: React.FC<CashierDashboardPageProps> = ({ currentUser, onNavigate }) => {
  const sales = mockDatabaseService.getSales();
  const expenses = mockDatabaseService
    .getPurchasesAndExpenses()
    .filter((e) => e.transaction_type === 'EXPENSE');
  const attendances = mockDatabaseService.getAttendances();

  const todayStr = new Date().toISOString().split('T')[0];
  const todaySales = sales.filter((s) => s.created_at.startsWith(todayStr));
  const todayTotalRevenue = todaySales.reduce((acc, s) => acc + s.grand_total, 0);
  const todayCashSales = todaySales
    .filter((s) => s.payment_method === 'CASH')
    .reduce((acc, s) => acc + s.grand_total, 0);

  const todayExpenses = expenses.filter((e) => e.created_at.startsWith(todayStr));
  const todayExpenseAmount = todayExpenses.reduce((acc, e) => acc + e.total_amount, 0);

  // Cash in drawer estimated: Cash sales - Cash expenses
  const cashInDrawer = Math.max(0, todayCashSales - todayExpenseAmount);

  const myTodayAttendance = attendances.find(
    (a) => a.user_id === currentUser.id && a.date === todayStr
  );

  return (
    <div className="space-y-5 text-slate-800 dark:text-zinc-100">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              Dashboard Kasir &amp; Penjualan
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold border border-zinc-200 dark:border-zinc-700">
              CASHIER WORKSPACE
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Ringkasan omset kasir hari ini, saldo laci kas, kas kecil keluar, dan status kehadiran shift.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('quick-expense')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-semibold border border-zinc-200 dark:border-zinc-700 shadow-2xs cursor-pointer transition-all"
          >
            <Receipt className="w-3.5 h-3.5 text-zinc-600" />
            <span>Kas Keluar Cepat</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pos-terminal')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-xs font-semibold text-white dark:text-zinc-900 shadow-xs cursor-pointer transition-all"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Buka Kasir POS</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Total Penjualan Hari Ini
            </span>
            <div className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              Rp {todayTotalRevenue.toLocaleString('id-ID')}
            </div>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">
              {todaySales.length} Transaksi Selesai
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Estimasi Uang Fisik Laci
            </span>
            <div className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              Rp {cashInDrawer.toLocaleString('id-ID')}
            </div>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">
              Tunai Laci Kasir
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Kas Keluar Hari Ini
            </span>
            <div className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              Rp {todayExpenseAmount.toLocaleString('id-ID')}
            </div>
            <span className="text-[10px] text-zinc-500 font-medium">
              {todayExpenses.length} Bukti Pengeluaran
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Presensi Shift Saya
            </span>
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
              {myTodayAttendance?.clock_in_time ? (
                <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Masuk: {myTodayAttendance.clock_in_time}
                </span>
              ) : (
                <span className="text-zinc-500 flex items-center gap-1">
                  <Clock className="w-4 h-4" /> Belum Clock In
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('attendance-kiosk')}
              className="text-[10px] text-zinc-600 dark:text-zinc-300 hover:underline font-medium mt-0.5 block cursor-pointer"
            >
              Buka Kiosk Absensi &rarr;
            </button>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <Clock className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Sales Transactions */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Riwayat Transaksi Struk Kasir
              </h3>
              <p className="text-xs text-slate-400">Daftar transaksi penjualan POS kasir hari ini.</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pos-terminal')}
              className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-zinc-100 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Kasir Baru <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-zinc-800/50 text-slate-500 dark:text-zinc-400 uppercase text-[10px] font-semibold border-b border-slate-100 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-3">No. Nota</th>
                  <th className="px-4 py-3">Waktu</th>
                  <th className="px-4 py-3">Metode Bayar</th>
                  <th className="px-4 py-3 text-right">Total Transaksi</th>
                  <th className="px-4 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                {sales.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-slate-400">
                      <Store className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-zinc-600 opacity-60" />
                      <p className="font-medium text-slate-600 dark:text-zinc-300">Belum ada transaksi struk kasir hari ini</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Buka POS Kasir Terminal untuk melayani penjualan pelanggan.</p>
                    </td>
                  </tr>
                ) : (
                  sales.slice(0, 8).map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900 dark:text-zinc-100">
                        {sale.receipt_number}
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">
                        {new Date(sale.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300">
                          {sale.payment_method}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 dark:text-zinc-100">
                        Rp {sale.grand_total.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          SELESAI
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Actions & Short Guides */}
        <div className="space-y-4">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
              Aksi Cepat Kasir
            </h3>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('pos-terminal')}
                className="w-full text-left p-3 rounded-lg border border-zinc-200 dark:border-zinc-700/60 bg-zinc-50/70 dark:bg-zinc-800/30 hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                    Buka Kasir POS Terminal
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Scan barcode atau pilih barang untuk checkout
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-900 group-hover:translate-x-1 transition-all" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('quick-expense')}
                className="w-full text-left p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Input Kas Keluar Cepat
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Catat pengeluaran galon, plastik, listrik, atau ATK
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('attendance-kiosk')}
                className="w-full text-left p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors flex items-center justify-between group cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    Kiosk Absensi Live
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    Clock In / Clock Out shift harian kasir
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 p-4">
            <div className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100 font-semibold text-xs mb-1">
              <Calendar className="w-4 h-4 text-zinc-500" />
              SOP Serah Terima Shift
            </div>
            <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Pastikan seluruh bukti nota kas kecil tersimpan rapi dan saldo tunai pada laci cocok dengan estimasi uang fisik sebelum mengakhiri shift.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
