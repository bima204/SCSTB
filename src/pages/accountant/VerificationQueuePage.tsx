import React, { useState, useRef, useEffect } from 'react';
import {
  CheckSquare,
  ShieldCheck,
  CheckCircle,
  XCircle,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  AlertTriangle,
  Receipt,
  Package,
  Filter,
  Search,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  X,
} from 'lucide-react';
import { User, PurchaseAndExpense } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { formatTanggalWIB } from '../../utils/dateFormat';
import { PopupAlertModal, PopupAlertState } from '../../components/common/PopupAlertModal';

interface VerificationQueuePageProps {
  currentUser: User;
}

export const VerificationQueuePage: React.FC<VerificationQueuePageProps> = ({ currentUser }) => {
  const [transactions, setTransactions] = useState<PurchaseAndExpense[]>(
    mockDatabaseService.getPurchasesAndExpenses()
  );
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTxId, setSelectedTxId] = useState<string>(
    transactions.find((t) => t.status === 'PENDING')?.id || transactions[0]?.id || ''
  );
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [isAllQueueModalOpen, setIsAllQueueModalOpen] = useState(false);
  const [popupAlert, setPopupAlert] = useState<PopupAlertState | null>(null);
  const queueScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    mockDatabaseService.syncWithDatabase().then((ok) => {
      if (ok) {
        const fresh = mockDatabaseService.getPurchasesAndExpenses();
        setTransactions(fresh);
        setSelectedTxId((prev) =>
          fresh.some((t) => t.id === prev)
            ? prev
            : fresh.find((t) => t.status === 'PENDING')?.id || fresh[0]?.id || ''
        );
      }
    });
  }, []);

  const filteredTransactions = transactions.filter((t) => {
    const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
    const matchesSearch =
      t.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.supplier_name && t.supplier_name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (t.creator_name && t.creator_name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  const pendingList = transactions.filter((t) => t.status === 'PENDING');
  const activeTxId = filteredTransactions.some((t) => t.id === selectedTxId)
    ? selectedTxId
    : filteredTransactions[0]?.id || '';
  const selectedTx = filteredTransactions.find((t) => t.id === activeTxId);
  const journals = selectedTx
    ? mockDatabaseService.getJournals().filter((j) => j.source_document_id === selectedTx.id)
    : [];

  const refreshList = () => {
    const updated = mockDatabaseService.getPurchasesAndExpenses();
    setTransactions(updated);
    if (!updated.find((t) => t.id === selectedTxId)) {
      setSelectedTxId(updated.find((t) => t.status === 'PENDING')?.id || updated[0]?.id || '');
    }
  };

  const handleApprove = () => {
    if (!selectedTx) return;
    mockDatabaseService.approveTransaction(selectedTx.id, currentUser);
    setPopupAlert({
      type: 'success',
      title: 'Transaksi Disetujui!',
      message: `Dokumen ${selectedTx.invoice_number} berhasil diverifikasi dan jurnal resmi telah diposting ke Buku Besar.`,
    });
    refreshList();
  };

  const handleRejectConfirm = () => {
    if (!selectedTx) return;
    if (!rejectReason.trim()) {
      setPopupAlert({
        type: 'error',
        title: 'Alasan Wajib Diisi',
        message: 'Masukkan alasan penolakan terlebih dahulu sebelum menolak transaksi.',
      });
      return;
    }
    const inv = selectedTx.invoice_number;
    mockDatabaseService.rejectTransaction(selectedTx.id, currentUser, rejectReason);
    setRejectModalOpen(false);
    setRejectReason('');
    setPopupAlert({
      type: 'success',
      title: 'Transaksi Ditolak',
      message: `Dokumen ${inv} berhasil ditolak dan jurnal terkait telah dibatalkan (rollback).`,
    });
    refreshList();
  };

  return (
    <div className="min-h-full flex flex-col space-y-4 text-slate-800 dark:text-zinc-100 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />
            Antrean Verifikasi Transaksi (Split-Screen UI)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Inspeksi visual side-by-side berkas foto nota vs fisik barang dari Admin &amp; Kasir sebelum posting GL.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-zinc-500 flex items-center gap-1 font-semibold">
              <Filter className="w-3.5 h-3.5" />
              Status:
            </span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-zinc-200 text-xs font-semibold text-zinc-800 shadow-2xs focus:outline-none focus:border-zinc-900"
            >
              <option value="ALL">Semua Transaksi</option>
              <option value="PENDING">Khusus PENDING (Menunggu)</option>
              <option value="APPROVED">Hanya APPROVED (Posting Resmi)</option>
              <option value="REJECTED">Hanya REJECTED (Ditolak)</option>
            </select>
          </div>

          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200">
            {pendingList.length} Menunggu Verifikasi
          </span>
        </div>
      </div>

      {/* Split Screen Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-0">
        {/* Left Sub-column: Queue selector & Visual Inspector */}
        <div className="lg:col-span-7 flex flex-col gap-3 min-h-0">
          <div className="rounded-2xl bg-slate-50/80 dark:bg-zinc-900/50 border border-slate-200/80 dark:border-zinc-800 p-2.5 space-y-2 shrink-0">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                Antrean Dokumen ({filteredTransactions.length})
              </span>
              {filteredTransactions.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => queueScrollRef.current?.scrollBy({ left: -260, behavior: 'smooth' })}
                    className="w-7 h-7 rounded-full border border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                    title="Geser ke kiri"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => queueScrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' })}
                    className="w-7 h-7 rounded-full border border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                    title="Geser ke kanan"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAllQueueModalOpen(true)}
                    className="px-3 py-1 rounded-full border border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-100 text-slate-700 dark:text-zinc-200 text-[11px] font-semibold transition-colors cursor-pointer shadow-2xs flex items-center gap-1.5"
                    title="Lihat semua kartu transaksi dalam tampilan grid"
                  >
                    <LayoutGrid className="w-3 h-3 text-lime-600" />
                    <span>Lihat Semua</span>
                  </button>
                </div>
              )}
            </div>

            <div
              ref={queueScrollRef}
              className="flex items-center gap-2.5 overflow-x-auto pb-0.5 min-w-0 scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
            >
              {filteredTransactions.length === 0 ? (
                <div className="w-full p-4 rounded-xl border border-dashed border-slate-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-950 text-center text-xs text-slate-400">
                  Tidak ada transaksi dengan status yang dipilih.
                </div>
              ) : (
                filteredTransactions.map((tx) => {
                  const isSelected = tx.id === activeTxId;
                  let badgeColor = 'bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200/80';
                  if (tx.status === 'APPROVED') badgeColor = 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200/80';
                  if (tx.status === 'REJECTED') badgeColor = 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border-rose-200/80';

                  return (
                    <button
                      key={tx.id}
                      onClick={() => {
                        setSelectedTxId(tx.id);
                        setZoomLevel(1);
                      }}
                      className={`p-3 rounded-xl border text-left shrink-0 w-52 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-lime-500/80 bg-white dark:bg-zinc-900 ring-2 ring-lime-400/25 shadow-xs'
                          : 'border-slate-200/70 dark:border-zinc-800 bg-white/75 dark:bg-zinc-950 hover:bg-white hover:border-slate-300 dark:hover:bg-zinc-900'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-mono text-slate-400 dark:text-zinc-400 truncate">{tx.invoice_number}</span>
                        <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-md border uppercase ${badgeColor}`}>
                          {tx.status}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-800 dark:text-zinc-100 truncate">
                        {tx.transaction_type === 'PURCHASE' ? tx.supplier_name : tx.expense_category}
                      </div>
                      <div className="text-xs font-mono font-bold text-slate-900 dark:text-zinc-100 mt-1 tabular-nums">
                        Rp {tx.total_amount.toLocaleString('id-ID')}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {selectedTx ? (
            <div className="flex-1 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 flex flex-col overflow-hidden shadow-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800 shrink-0">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    Inspektor Foto Live WebRTC (Watermark WIB)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.2))}
                    className="p-1 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono text-slate-600 dark:text-zinc-400 px-1 font-bold">
                    {Math.round(zoomLevel * 100)}%
                  </span>
                  <button
                    onClick={() => setZoomLevel((z) => Math.min(2.5, z + 0.2))}
                    className="p-1 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setZoomLevel(1)}
                    className="p-1 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-slate-700 dark:text-zinc-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto p-2 grid grid-cols-1 md:grid-cols-2 gap-4 items-center justify-center">
                <div className="flex flex-col items-center justify-center h-full">
                  <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1 flex items-center gap-1">
                    <Receipt className="w-3.5 h-3.5 text-zinc-500" />
                    Bukti Nota / Faktur
                  </span>
                  <div className="w-full flex-1 flex items-center justify-center overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-1">
                    <img
                      src={selectedTx.receipt_image_url}
                      alt="Faktur"
                      style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
                      className="max-h-64 object-contain transition-transform duration-150"
                    />
                  </div>
                </div>

                {selectedTx.goods_image_url ? (
                  <div className="flex flex-col items-center justify-center h-full">
                    <span className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1 flex items-center gap-1">
                      <Package className="w-3.5 h-3.5 text-zinc-500" />
                      Fisik Barang Tiba di Gudang
                    </span>
                    <div className="w-full flex-1 flex items-center justify-center overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-1">
                      <img
                        src={selectedTx.goods_image_url}
                        alt="Fisik Barang"
                        style={{ transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }}
                        className="max-h-64 object-contain transition-transform duration-150"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full p-6 text-center text-slate-400 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl bg-slate-50/50 dark:bg-zinc-950/40">
                    <Receipt className="w-8 h-8 text-slate-300 dark:text-zinc-700 mb-2" />
                    <p className="text-xs">Transaksi pengeluaran kas kecil tunggal (tanpa barang gudang).</p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
              Pilih transaksi di atas untuk meninjau bukti foto.
            </div>
          )}
        </div>

        {/* Right Sub-column: Metadata & GL Journal Lines */}
        {selectedTx && (
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 overflow-y-auto shadow-xs">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800">
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 dark:text-zinc-400 font-bold">
                    Dokumen: {selectedTx.transaction_type}
                  </span>
                  <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100">{selectedTx.invoice_number}</h3>
                </div>
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full border uppercase ${
                    selectedTx.status === 'PENDING'
                      ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300'
                      : selectedTx.status === 'APPROVED'
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300'
                      : 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border-rose-300'
                  }`}
                >
                  {selectedTx.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800">
                  <span className="text-[10px] text-slate-400 block">Diajukan Oleh</span>
                  <span className="font-bold text-slate-800 dark:text-zinc-200">{selectedTx.creator_name || 'Staff'}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800">
                  <span className="text-[10px] text-slate-400 block">Metode Pembayaran</span>
                  <span className="font-bold text-slate-800 dark:text-zinc-200">{selectedTx.payment_method}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800">
                  <span className="text-[10px] text-slate-400 block">Tanggal Dokumen</span>
                  <span className="font-mono font-semibold text-slate-700 dark:text-zinc-200">
                    {formatTanggalWIB(selectedTx.created_at)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-100 dark:border-zinc-800">
                  <span className="text-[10px] text-slate-400 block">Total Nominal</span>
                  <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">
                    Rp {selectedTx.total_amount.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {selectedTx.items && selectedTx.items.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
                    Daftar Barang Masuk
                  </h4>
                  <div className="rounded-xl border border-slate-200 dark:border-zinc-800 overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 dark:bg-zinc-950 text-slate-500 dark:text-zinc-400 text-[10px]">
                        <tr>
                          <th className="p-2.5">Produk</th>
                          <th className="p-2.5 text-center">Qty</th>
                          <th className="p-2.5 text-right">Biaya/Unit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 bg-white dark:bg-zinc-900/40">
                        {selectedTx.items.map((i) => (
                          <tr key={i.id}>
                            <td className="p-2.5 font-bold text-slate-800 dark:text-zinc-200">{i.product_name}</td>
                            <td className="p-2.5 text-center font-mono font-semibold">{i.quantity}</td>
                            <td className="p-2.5 text-right font-mono text-slate-600">Rp {i.unit_cost.toLocaleString('id-ID')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* General Ledger Preview */}
              <div className="space-y-1.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400 flex items-center justify-between">
                  <span>Jurnal Buku Besar Terkait (GL)</span>
                  <span className="text-[10px] font-mono text-slate-400">Balance</span>
                </h4>
                <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-2.5 space-y-1.5 text-xs font-mono">
                  {journals.map((j) => (
                    <div key={j.id} className="flex justify-between items-center py-1 border-b border-slate-200 dark:border-zinc-800 last:border-0">
                      <div>
                        <span className="text-zinc-900 dark:text-zinc-100 font-bold mr-1">[{j.account_code}]</span>
                        <span className="text-slate-700 dark:text-zinc-300 font-sans">{j.account_name}</span>
                      </div>
                      <div className="text-right">
                        {j.debit > 0 && <span className="text-emerald-600 dark:text-emerald-400 font-bold">Dr Rp {j.debit.toLocaleString('id-ID')}</span>}
                        {j.credit > 0 && <span className="text-slate-600 dark:text-zinc-300 font-bold">Cr Rp {j.credit.toLocaleString('id-ID')}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {selectedTx.status === 'PENDING' ? (
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 flex gap-3">
                <button
                  type="button"
                  onClick={() => setRejectModalOpen(true)}
                  className="flex-1 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-xs font-bold text-rose-700 dark:text-rose-200 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  Tolak (Rollback Stok)
                </button>
                <button
                  type="button"
                  onClick={handleApprove}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white shadow-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <CheckCircle className="w-4 h-4" />
                  {selectedTx.transaction_type === 'PURCHASE'
                    ? 'Terbitkan Invoice & Posting Jurnal'
                    : '1-Click Approve Kas Keluar'}
                </button>
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 text-center text-xs text-slate-500">
                Dokumen telah berstatus <span className="font-bold text-slate-800 dark:text-zinc-200 uppercase">{selectedTx.status}</span>.
              </div>
            )}
          </div>
        )}
      </div>

      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">Konfirmasi Penolakan Transaksi</h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Sistem akan secara otomatis <strong>mengembalikan penambahan stok (rollback)</strong> dan menandai jurnal terkait sebagai REJECTED.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Alasan Penolakan <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Contoh: Bukti fisik barang tidak cocok atau nota buram..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-300 dark:border-zinc-700 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 text-xs font-semibold text-slate-700 dark:text-zinc-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleRejectConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white shadow-md cursor-pointer"
              >
                Tolak &amp; Rollback Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal Lihat Semua Kartu Antrean (Grid) */}
      {isAllQueueModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsAllQueueModalOpen(false)}
        >
          <div
            className="w-full max-w-4xl rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-6 shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
                  <LayoutGrid className="w-4 h-4 text-lime-600" />
                  <span>Semua Antrean Transaksi ({filteredTransactions.length})</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Pilih kartu transaksi di bawah untuk langsung melihat foto nota, fisik barang, dan jurnalnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAllQueueModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari No. Faktur, Supplier, atau Pengaju..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-slate-800"
              />
            </div>

            <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pr-1">
              {filteredTransactions.map((tx) => {
                const isSelected = tx.id === activeTxId;
                let badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
                if (tx.status === 'APPROVED') badgeColor = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                if (tx.status === 'REJECTED') badgeColor = 'bg-rose-50 text-rose-700 border-rose-200';

                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => {
                      setSelectedTxId(tx.id);
                      setZoomLevel(1);
                      setIsAllQueueModalOpen(false);
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono font-bold text-slate-700 truncate">
                        {tx.invoice_number}
                      </span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border uppercase ${badgeColor}`}>
                        {tx.status}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {tx.transaction_type === 'PURCHASE' ? tx.supplier_name : tx.expense_category}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {formatTanggalWIB(tx.created_at)} &bull; {tx.creator_name || 'Admin'}
                    </div>
                    <div className="text-xs font-mono font-black text-slate-900 pt-1 border-t border-slate-100">
                      Rp {tx.total_amount.toLocaleString('id-ID')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      <PopupAlertModal alert={popupAlert} onClose={() => setPopupAlert(null)} />
    </div>
  );
};
