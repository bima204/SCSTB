import React, { useState, useEffect } from 'react';
import {
  Truck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  MapPin,
  Check,
  Calendar,
} from 'lucide-react';
import { User, DeliveryOrder, Attendance } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { ActivePage } from '../../components/layout/AppSidebar';

interface DistributorDashboardPageProps {
  currentUser: User;
  onNavigate: (page: ActivePage) => void;
}

export const DistributorDashboardPage: React.FC<DistributorDashboardPageProps> = ({
  currentUser,
  onNavigate,
}) => {
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>(() =>
    mockDatabaseService.getDeliveryOrders()
  );
  const [attendances, setAttendances] = useState<Attendance[]>(() =>
    mockDatabaseService.getAttendances()
  );

  useEffect(() => {
    let mounted = true;
    mockDatabaseService
      .syncWithDatabase()
      .then((ok) => {
        if (!ok || !mounted) return;
        setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
        setAttendances(mockDatabaseService.getAttendances());
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const today = new Date().toISOString().split('T')[0];
  const todayAtt = attendances.find(
    (a) => a.user_id === currentUser.id && String(a.date || '').slice(0, 10) === today
  );

  const pendingDOs = deliveryOrders.filter((d) => d.status !== 'DELIVERED');
  const deliveredDOs = deliveryOrders.filter((d) => d.status === 'DELIVERED');
  const allComplaints = deliveryOrders.flatMap((d) => d.complaints || []);
  const openComplaints = allComplaints.filter((c) => c.status === 'OPEN');

  const handleMarkDelivered = (doId: string) => {
    mockDatabaseService.updateDeliveryOrderStatus(doId, 'DELIVERED');
    setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-lime-400/20 text-lime-300 text-[10px] font-bold uppercase tracking-wider">
            <Truck className="w-3 h-3" /> Dashboard Distribusi
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1.5">
            Halo, {currentUser.name}
          </h1>
          <p className="text-xs text-slate-300 mt-0.5">
            Pantau pengiriman aktif, konfirmasi barang sampai, dan status absensi harian Anda.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('delivery-order-list')}
            className="px-3.5 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-lime-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Truck className="w-4 h-4" />
            <span>Buka Pengiriman</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('attendance-kiosk')}
            className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Clock className="w-4 h-4 text-lime-300" />
            <span>Presensi</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Dalam Pengiriman</span>
            <Truck className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {pendingDOs.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Menunggu konfirmasi sampai</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Sudah Sampai</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-2">
            {deliveredDOs.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Total SJ terkirim</div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Report Returan</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {allComplaints.length}
          </div>
          <div className="text-[11px] text-rose-600 font-semibold mt-0.5">
            {openComplaints.length} terbuka (Open)
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold">Absen Hari Ini</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-base font-extrabold text-slate-900 dark:text-white mt-2">
            {todayAtt
              ? todayAtt.clock_out_time
                ? 'Sudah Pulang'
                : 'Sudah Masuk'
              : 'Belum Absen'}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {todayAtt
              ? `Masuk: ${todayAtt.clock_in_time}${todayAtt.clock_out_time ? ` • Pulang: ${todayAtt.clock_out_time}` : ''}`
              : 'Klik Presensi untuk Clock-In'}
          </div>
        </div>
      </div>

      {/* Daftar Pengiriman Perlu Konfirmasi */}
      <div className="rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Truck className="w-4 h-4 text-lime-600" />
            <span>Pengiriman Menunggu Konfirmasi Sampai</span>
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('delivery-order-list')}
            className="text-xs font-bold text-lime-700 hover:text-lime-800 cursor-pointer flex items-center gap-1"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {pendingDOs.length === 0 ? (
          <div className="p-6 text-center rounded-xl bg-slate-50 dark:bg-zinc-800/50 text-xs text-slate-500">
            Semua Surat Jalan saat ini sudah berstatus <strong>Sudah Sampai</strong>.
          </div>
        ) : (
          <div className="space-y-2.5">
            {pendingDOs.map((d) => (
              <div
                key={d.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {d.do_number}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 text-teal-700 border border-teal-200">
                      {d.status}
                    </span>
                  </div>
                  <div className="font-bold text-slate-800 dark:text-zinc-200">{d.customer_name}</div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{d.shipping_address}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 shrink-0" />
                    <span>Tgl Kirim: {d.delivery_date} • {d.items.length} item</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleMarkDelivered(d.id)}
                  className="px-3.5 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Check className="w-4 h-4" />
                  <span>Sampai</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
