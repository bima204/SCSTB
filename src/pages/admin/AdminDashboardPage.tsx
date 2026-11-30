import React from 'react';
import {
  Package,
  Truck,
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  ShieldCheck,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { User } from '../../types/accounting';

interface AdminDashboardPageProps {
  currentUser: User;
  onNavigate: (page: any) => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ currentUser, onNavigate }) => {
  const products = mockDatabaseService.getProducts();
  const purchases = mockDatabaseService
    .getPurchasesAndExpenses()
    .filter((p) => p.transaction_type === 'PURCHASE');
  const movements = mockDatabaseService.getStockMovements();

  const totalStock = products.reduce((acc, p) => acc + p.current_stock, 0);
  const lowStockCount = products.filter((p) => p.current_stock <= p.min_stock_alert).length;
  const pendingPurchases = purchases.filter((p) => p.status === 'PENDING').length;
  const recentMovements = movements.slice(0, 5);

  return (
    <div className="space-y-5 text-slate-800 dark:text-zinc-100">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
              Dashboard Gudang, Distribusi &amp; Kas
            </h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold border border-zinc-200 dark:border-zinc-700">
              ADMIN WORKSPACE
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Ringkasan stok gudang, penerimaan supplier, faktur/surat jalan, dan kas keluar operasional.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('invoices-delivery')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-800 shadow-2xs cursor-pointer transition-all"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Faktur &amp; Surat Jalan</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('quick-expense')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-800 shadow-2xs cursor-pointer transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Kas Keluar Cepat</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('purchase-receive')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-zinc-200 text-xs font-semibold text-white dark:text-zinc-900 shadow-xs cursor-pointer transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Input Penerimaan Baru</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Total Fisik Barang
            </span>
            <div className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              {totalStock} <span className="text-xs font-normal text-zinc-400">Unit</span>
            </div>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-medium">
              {products.length} SKU terdaftar
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Stok Menipis (Alert)
            </span>
            <div className="text-2xl font-bold font-mono text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
              {lowStockCount} <span className="text-xs font-normal text-zinc-400">SKU</span>
            </div>
            <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
              Perlu order ulang
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 flex items-center justify-center text-amber-700 dark:text-amber-400">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Menunggu Verifikasi
            </span>
            <div className="text-2xl font-bold font-mono text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              {pendingPurchases} <span className="text-xs font-normal text-zinc-400">Faktur</span>
            </div>
            <span className="text-[10px] text-zinc-500 font-medium">
              Antrean verifikator
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-300">
            <Truck className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-medium text-zinc-500 dark:text-zinc-400 block">
              Kamera Anti-Fraud
            </span>
            <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400 mt-1">
              AKTIF
            </div>
            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">
              Foto ganda live WebRTC
            </span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Tables Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Products Stock Table */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-100 dark:border-zinc-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Daftar Stok Produk Gudang
            </h3>
            <span className="text-xs font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {products.length} Item
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="text-[10px] text-slate-400 uppercase border-b border-slate-100 dark:border-zinc-800">
                <tr>
                  <th className="py-2">SKU &amp; Nama</th>
                  <th className="py-2 text-center">Stok</th>
                  <th className="py-2 text-right">Biaya HPP</th>
                  <th className="py-2 text-right">Harga Jual</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-[11px]">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5">
                      <div className="font-bold font-sans text-slate-800 dark:text-zinc-100">{p.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{p.sku}</div>
                    </td>
                    <td className="py-2.5 text-center">
                      <span
                        className={`font-bold px-2 py-0.5 rounded ${
                          p.current_stock <= p.min_stock_alert
                            ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 font-mono'
                            : 'bg-slate-100 dark:bg-zinc-800 text-slate-800 dark:text-zinc-200 font-mono'
                        }`}
                      >
                        {p.current_stock} {p.unit}
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-bold text-slate-600 dark:text-zinc-300">
                      Rp {p.cost_price.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 text-right font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      Rp {p.selling_price.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Stock Movement Feed */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Aktivitas Mutasi Terakhir
            </h3>
            <span className="text-xs font-mono text-slate-400">Live Feed</span>
          </div>

          <div className="space-y-2">
            {recentMovements.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Belum ada pergerakan stok. Mulai dengan input penerimaan barang dari supplier.
              </div>
            ) : (
              recentMovements.map((m) => (
                <div
                  key={m.id}
                  className="p-3 rounded-xl border border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-zinc-200 font-sans">{m.product_name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      Ref: {m.reference_id} &bull; {new Date(m.created_at).toLocaleTimeString('id-ID')}
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-mono font-black ${
                        m.quantity > 0 ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                    </span>
                    <span className="block text-[9px] uppercase font-bold text-slate-400">
                      {m.movement_type}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
