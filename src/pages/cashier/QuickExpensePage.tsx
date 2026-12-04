import React, { useState, useEffect } from 'react';
import { Receipt, ArrowRight, CheckCircle2, AlertTriangle, ShieldCheck, Filter, Search, FileText, Eye, X } from 'lucide-react';
import { User, PaymentMethod, PurchaseAndExpense } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RealtimeCameraCapture } from '../../components/camera/RealtimeCameraCapture';
import { RupiahInput } from '../../components/common/RupiahInput';
import { PopupAlertModal } from '../../components/common/PopupAlertModal';

interface QuickExpensePageProps {
  currentUser: User;
}

export const QuickExpensePage: React.FC<QuickExpensePageProps> = ({ currentUser }) => {
  const isOwnerReadOnly = false;
  const [activeTab, setActiveTab] = useState<'form' | 'history'>('form');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [expenses, setExpenses] = useState<PurchaseAndExpense[]>(() =>
    mockDatabaseService.getPurchasesAndExpenses().filter((p) => p.transaction_type === 'EXPENSE')
  );
  const [previewPhotoTx, setPreviewPhotoTx] = useState<PurchaseAndExpense | null>(null);

  useEffect(() => {
    mockDatabaseService.syncWithDatabase().then((ok) => {
      if (ok) {
        setExpenses(
          mockDatabaseService.getPurchasesAndExpenses().filter((p) => p.transaction_type === 'EXPENSE')
        );
      }
    });
  }, []);

  const canAutoApprove = currentUser.role === 'accountant' || currentUser.role === 'owner';

  const [invoiceNumber, setInvoiceNumber] = useState(`EXP-${Date.now().toString().slice(-6)}`);
  const [category, setCategory] = useState('Plastik & Kemasan');
  const [amount, setAmount] = useState<number>(35000);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [receiptPhoto, setReceiptPhoto] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const expenseCategories = [
    'Plastik & Kemasan',
    'Bensin & Transport Toko',
    'Listrik, Air & Internet',
    'Konsumsi Karyawan Lembur',
    'Kebersihan & Perlengkapan Kasir',
    'Lain-lain',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!receiptPhoto) {
      setNotification({
        type: 'error',
        message: 'Anti-Fraud Wajib: Foto struk/nota fisik pengeluaran wajib diambil langsung via kamera WebRTC!',
      });
      return;
    }

    if (amount <= 0) {
      setNotification({ type: 'error', message: 'Nominal pengeluaran harus lebih besar dari Rp 0' });
      return;
    }

    try {
      mockDatabaseService.createExpense({
        transaction_type: 'EXPENSE',
        invoice_number: invoiceNumber,
        payment_method: paymentMethod,
        total_amount: amount,
        receipt_image_url: receiptPhoto,
        expense_category: category,
        notes,
        created_by: currentUser.id,
        creator_name: currentUser.name,
        autoApprove: canAutoApprove,
      });

      setExpenses(
        mockDatabaseService.getPurchasesAndExpenses().filter((p) => p.transaction_type === 'EXPENSE')
      );

      setNotification({
        type: 'success',
        message: canAutoApprove
          ? `Pengeluaran kas kecil ${invoiceNumber} berhasil disimpan & langsung APPROVED ke MySQL! Bukti foto tersimpan di Riwayat Kas Keluar & dapat dilihat Owner.`
          : `Pengeluaran kas kecil ${invoiceNumber} berhasil dicatat! Jurnal PENDING diteruskan ke Antrean Verifikasi Akuntan.`,
      });

      setInvoiceNumber(`EXP-${Date.now().toString().slice(-6)}`);
      setReceiptPhoto('');
      setNotes('');
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Gagal menyimpan pengeluaran' });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5 text-slate-800 dark:text-zinc-100">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />
            Pengeluaran Kas Kecil Cepat (Kasir &amp; Operasional)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Pencatatan pengeluaran harian kas laci (Plastik, Bensin, Konsumsi) dengan wajib foto nota real-time ber-watermark.
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
              activeTab === 'form'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Form Pengajuan
          </button>
          <button
            type="button"
            onClick={() => {
              setExpenses(mockDatabaseService.getPurchasesAndExpenses().filter((p) => p.transaction_type === 'EXPENSE'));
              setActiveTab('history');
            }}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Riwayat Kas Keluar
          </button>
        </div>
      </div>

      <PopupAlertModal alert={notification} onClose={() => setNotification(null)} />

      {activeTab === 'form' ? (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Form details */}
        <div className="md:col-span-7 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
            Rincian Pengeluaran Toko
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Kategori Pengeluaran <span className="text-rose-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900"
              >
                {expenseCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Nomor Bukti <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Sumber Dana <span className="text-rose-500">*</span>
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100"
                >
                  <option value="CASH">Kas Laci Kasir (1-101)</option>
                  <option value="BANK">Rekening Bank (1-102)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Nominal Biaya (Rp) <span className="text-rose-500">*</span>
              </label>
              <RupiahInput
                required
                value={amount}
                onChange={setAmount}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-sm font-bold text-zinc-900 dark:text-zinc-100 font-mono tabular-nums text-right focus:outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Keterangan / Keperluan
              </label>
              <textarea
                rows={3}
                placeholder="Contoh: Beli bensin motor operasional antar barang atau kresek HD..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900"
              />
            </div>
          </div>
        </div>

        {/* Anti-Fraud Camera Panel */}
        <div className="md:col-span-5 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            Bukti Foto Struk Asli (Live)
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400">
            Dilarang upload foto galeri. Sistem menyematkan timestamp WIB dan identitas kasir permanen.
          </p>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950">
            <RealtimeCameraCapture
              label="Foto Struk / Nota Pembelian"
              userName={currentUser.name}
              facingMode="environment"
              value={receiptPhoto}
              onCapture={(dataUrl) => setReceiptPhoto(dataUrl)}
            />
          </div>

          {isOwnerReadOnly ? (
            <div className="w-full py-3 px-4 rounded-xl font-semibold text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-center">
              Mode Monitoring (Read-Only Owner): Pengajuan kas kecil hanya dilakukan oleh Kasir atau Admin operasional.
            </div>
          ) : (
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl font-semibold text-xs bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 text-white flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <span>{canAutoApprove ? 'Simpan Kas Keluar (Auto-Approve)' : 'Simpan & Ajukan ke Verifikator'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
        </form>
      ) : (
        /* Tab Riwayat Kas Keluar dengan Dropdown Filter Status */
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {/* Filter Bar */}
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Cari nomor bukti / kategori / pemohon..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-800"
              />
            </div>

            {/* Status Dropdown Filter */}
            <div className="flex items-center gap-1.5 text-xs w-full sm:w-auto">
              <span className="text-slate-500 flex items-center gap-1 font-semibold text-[11px]">
                <Filter className="w-3.5 h-3.5" />
                Status:
              </span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 shadow-2xs focus:outline-none focus:border-slate-800"
              >
                <option value="ALL">Semua Transaksi Kas</option>
                <option value="PENDING">Khusus PENDING (Menunggu Verifikasi)</option>
                <option value="APPROVED">Hanya APPROVED (Posting Kas Resmi)</option>
                <option value="REJECTED">Hanya REJECTED (Ditolak)</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">No. Bukti</th>
                  <th className="p-3">Kategori</th>
                  <th className="p-3">Status Verifikasi</th>
                  <th className="p-3 text-right">Nominal (Rp)</th>
                  <th className="p-3">Petugas</th>
                  <th className="p-3">Keterangan</th>
                  <th className="p-3 text-center">Bukti Nota</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses
                  .filter((exp) => {
                    const matchStatus = statusFilter === 'ALL' || exp.status === statusFilter;
                    const matchSearch =
                      exp.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      (exp.expense_category && exp.expense_category.toLowerCase().includes(searchQuery.toLowerCase())) ||
                      (exp.creator_name && exp.creator_name.toLowerCase().includes(searchQuery.toLowerCase()));
                    return matchStatus && matchSearch;
                  })
                  .map((exp) => {
                    let badge = 'bg-amber-50 text-amber-700 border-amber-200';
                    if (exp.status === 'APPROVED') badge = 'bg-emerald-50 text-emerald-700 border-emerald-200';
                    if (exp.status === 'REJECTED') badge = 'bg-rose-50 text-rose-700 border-rose-200';

                    return (
                      <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-mono font-bold text-slate-900">
                          {exp.invoice_number}
                          <div className="text-[10px] text-slate-400 font-sans">
                            {new Date(exp.created_at).toLocaleDateString('id-ID')}
                          </div>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">{exp.expense_category}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${badge}`}>
                            {exp.status}
                          </span>
                        </td>
                        <td className="p-3 text-right font-black text-rose-600 tabular-nums">
                          Rp {exp.total_amount.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3 text-slate-600">{exp.creator_name || 'Kasir'}</td>
                        <td className="p-3 text-slate-500 max-w-xs truncate">{exp.notes || '-'}</td>
                        <td className="p-3 text-center">
                          {exp.receipt_image_url ? (
                            <button
                              type="button"
                              onClick={() => setPreviewPhotoTx(exp)}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>Lihat Nota</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Pratinjau Foto Nota (Bisa Dilihat Akuntan & Owner) */}
      {previewPhotoTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  Bukti Foto Nota: {previewPhotoTx.invoice_number}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {previewPhotoTx.expense_category} &bull; Rp {previewPhotoTx.total_amount.toLocaleString('id-ID')} &bull; Petugas: {previewPhotoTx.creator_name || '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPhotoTx(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-zinc-950 flex items-center justify-center max-h-[70vh] overflow-auto">
              <img
                src={previewPhotoTx.receipt_image_url}
                alt={`Bukti ${previewPhotoTx.invoice_number}`}
                className="max-w-full max-h-[60vh] rounded-xl border border-slate-200 dark:border-zinc-800 object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
