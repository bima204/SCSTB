import React, { useState } from 'react';
import { ShoppingBag, Plus, Trash2, ArrowRight, ShieldCheck, CheckCircle2, AlertTriangle, PackagePlus } from 'lucide-react';
import { User, PaymentMethod, Product } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RealtimeCameraCapture } from '../../components/camera/RealtimeCameraCapture';
import { RupiahInput } from '../../components/common/RupiahInput';
import { ProductManagementModal } from '../../components/products/ProductManagementModal';
import { PopupAlertModal } from '../../components/common/PopupAlertModal';

interface PurchaseReceivePageProps {
  currentUser: User;
  initialTab?: 'purchase' | 'adjustment';
  onNavigateTab?: (tab: 'purchase' | 'adjustment') => void;
}

export const PurchaseReceivePage: React.FC<PurchaseReceivePageProps> = ({
  currentUser,
  initialTab = 'purchase',
  onNavigateTab,
}) => {
  const isOwnerReadOnly = false;
  const [activeTab, setActiveTab] = useState<'purchase' | 'adjustment'>(initialTab);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const handleSelectTab = (tab: 'purchase' | 'adjustment') => {
    setActiveTab(tab);
    if (onNavigateTab) {
      onNavigateTab(tab);
    }
  };
  const [products, setProducts] = useState<Product[]>(() => mockDatabaseService.getProducts());
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);

  const [poNumber, setPoNumber] = useState(`PO-SPL-${Date.now().toString().slice(-6)}`);
  const [invoiceNumber, setInvoiceNumber] = useState(`NOTA-SPL-${Date.now().toString().slice(-6)}`);
  const [supplierName, setSupplierName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CREDIT');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [receiptImage, setReceiptImage] = useState<string>('');
  const [goodsImage, setGoodsImage] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<
    { productId: string; productName: string; unit: string; quantity: number; unitCost: number }[]
  >([{ productId: '', productName: '', unit: 'pcs', quantity: 0, unitCost: 0 }]);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [adjProductId, setAdjProductId] = useState(products[0]?.id || '');
  const [adjQuantity, setAdjQuantity] = useState(2);
  const [adjReason, setAdjReason] = useState('Kemasan bocor/pecah di gudang');

  const calculatedItems = items.map((i) => {
    const prod = products.find((p) => p.id === i.productId);
    return {
      product_id: i.productId,
      product_name: i.productName.trim() || (prod ? prod.name : ''),
      unit: i.unit.trim() || (prod ? prod.unit : 'pcs'),
      quantity: Number(i.quantity) || 0,
      unit_cost: Number(i.unitCost) || 0,
      subtotal: (Number(i.quantity) || 0) * (Number(i.unitCost) || 0),
    };
  });

  const totalAmount = calculatedItems.reduce((acc, curr) => acc + curr.subtotal, 0);

  const handleAddItem = () => {
    setItems([...items, { productId: '', productName: '', unit: 'pcs', quantity: 0, unitCost: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'productId') {
      const selected = products.find((p) => p.id === value);
      if (selected) {
        updated[index].productName = selected.name;
        updated[index].unit = selected.unit;
        updated[index].unitCost = selected.cost_price;
      } else {
        updated[index].productId = '';
      }
    } else if (field === 'productName') {
      const matched = products.find(
        (p) => p.name.toLowerCase() === String(value).trim().toLowerCase()
      );
      if (matched) {
        updated[index].productId = matched.id;
        updated[index].unit = matched.unit;
        if (!updated[index].unitCost) {
          updated[index].unitCost = matched.cost_price;
        }
      } else {
        updated[index].productId = '';
      }
    }
    setItems(updated);
  };

  const handleSavePurchase = (e: React.FormEvent) => {
    e.preventDefault();

    if (!poNumber.trim() || !invoiceNumber.trim() || !supplierName.trim()) {
      setNotification({
        type: 'error',
        message: 'Form Belum Lengkap: Nomor PO, Nomor Nota Supplier, dan Nama Supplier wajib diisi.',
      });
      return;
    }

    if (paymentMethod === 'CREDIT' && !dueDate) {
      setNotification({
        type: 'error',
        message: 'Form Belum Lengkap: Tanggal Jatuh Tempo wajib diisi untuk pembayaran KREDIT.',
      });
      return;
    }

    const hasIncompleteItem = items.some(
      (i) => !i.productName.trim() || Number(i.quantity) <= 0 || Number(i.unitCost) <= 0
    );
    if (items.length === 0 || hasIncompleteItem) {
      setNotification({
        type: 'error',
        message:
          'Form Belum Lengkap: Pastikan setiap baris barang sudah diisi Nama Barang, Qty Masuk (> 0), dan Biaya Satuan (> Rp 0).',
      });
      return;
    }

    if (!receiptImage || !goodsImage) {
      setNotification({
        type: 'error',
        message: 'Anti-Fraud Wajib: Keduanya (1. Foto Faktur & 2. Foto Fisik Barang) harus diambil live via kamera!',
      });
      return;
    }

    if (totalAmount <= 0) {
      setNotification({
        type: 'error',
        message: 'Total pembelian harus lebih dari Rp 0.',
      });
      return;
    }

    try {
      const currentCatalog = mockDatabaseService.getProducts();
      const resolvedItems = calculatedItems.map((item, idx) => {
        let resolvedProductId = item.product_id;
        if (!resolvedProductId) {
          const existing = currentCatalog.find(
            (p) => p.name.toLowerCase() === item.product_name.toLowerCase()
          );
          if (existing) {
            resolvedProductId = existing.id;
          } else {
            const newProd: Product = {
              id: `prd-${Date.now()}-${idx}`,
              sku: `SKU-${Date.now().toString().slice(-5)}-${idx + 1}`,
              barcode: '',
              name: item.product_name,
              category: 'Umum',
              unit: item.unit || 'pcs',
              cost_price: item.unit_cost,
              selling_price: 0,
              current_stock: 0,
              min_stock_alert: 5,
            };
            mockDatabaseService.saveProduct(newProd);
            resolvedProductId = newProd.id;
          }
        }
        return {
          id: `pi-${Date.now()}-${idx}`,
          product_id: resolvedProductId,
          product_name: item.product_name,
          quantity: item.quantity,
          unit_cost: item.unit_cost,
          subtotal: item.subtotal,
        };
      });

      mockDatabaseService.createPurchase({
        transaction_type: 'PURCHASE',
        invoice_number: invoiceNumber.trim(),
        supplier_name: supplierName.trim(),
        payment_method: paymentMethod,
        due_date: paymentMethod === 'CREDIT' ? dueDate : undefined,
        total_amount: totalAmount,
        receipt_image_url: receiptImage,
        goods_image_url: goodsImage,
        notes: notes.trim() ? `PO Ref: ${poNumber} | ${notes.trim()}` : `PO Ref: ${poNumber}`,
        items: resolvedItems,
        created_by: currentUser.id,
        creator_name: currentUser.name,
      });

      setProducts(mockDatabaseService.getProducts());
      setNotification({
        type: 'success',
        message: `Nota Penerimaan ${invoiceNumber} (PO: ${poNumber}) berhasil disimpan oleh ${currentUser.name}! Stok fisik seketika bertambah di gudang dan transaksi diteruskan ke Akuntan.`,
      });

      setPoNumber(`PO-SPL-${Date.now().toString().slice(-6)}`);
      setInvoiceNumber(`NOTA-SPL-${Date.now().toString().slice(-6)}`);
      setSupplierName('');
      setReceiptImage('');
      setGoodsImage('');
      setNotes('');
      setItems([{ productId: '', productName: '', unit: 'pcs', quantity: 0, unitCost: 0 }]);
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Gagal menyimpan penerimaan' });
    }
  };

  const handleSaveAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      mockDatabaseService.createStockAdjustment({
        productId: adjProductId,
        quantity: adjQuantity,
        reason: adjReason,
        user: currentUser,
      });

      setNotification({
        type: 'success',
        message: `Penyesuaian stok rusak/expired berhasil dicatat ke Beban Selisih Stok.`,
      });
      setAdjQuantity(1);
    } catch (err: any) {
      setNotification({ type: 'error', message: err.message || 'Gagal mencatat penyesuaian' });
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 text-slate-800 dark:text-zinc-100">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-slate-700" />
            Manajemen Penerimaan Barang &amp; Gudang (Admin)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Mencatat barang masuk supplier dengan verifikasi foto ganda wajib live WebRTC &amp; penyesuaian barang rusak.
          </p>
        </div>
      </div>

      <PopupAlertModal alert={notification} onClose={() => setNotification(null)} />

      {activeTab === 'purchase' ? (
        <div className="space-y-5">
          {/* Rekap Kebutuhan Dana Belanja Supplier (untuk diajukan ke Akuntan) */}
          {(() => {
            const activeOrders = mockDatabaseService
              .getKitchenOrders()
              .filter((o) => o.status === 'REQUESTED' || o.status === 'SHOPPING');
            const totalOrderFund = activeOrders.reduce((s, o) => s + o.total_estimated_cost, 0);
            const pendingPurchases = mockDatabaseService
              .getPurchasesAndExpenses()
              .filter((p) => p.transaction_type === 'PURCHASE' && p.status === 'PENDING');
            const totalPendingPurchase = pendingPurchases.reduce((s, p) => s + p.total_amount, 0);

            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Kebutuhan Dana Belanja Dapur MBG ({activeOrders.length} Pesanan)
                    </span>
                    <div className="text-lg font-black text-slate-900 font-mono mt-0.5">
                      Rp {totalOrderFund.toLocaleString('id-ID')}
                    </div>
                    <p className="text-[11px] text-slate-500">Estimasi modal belanja ke supplier</p>
                  </div>
                </div>
                <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/70 shadow-2xs flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                      Nota Supplier Menunggu Pencairan Akuntan ({pendingPurchases.length})
                    </span>
                    <div className="text-lg font-black text-amber-900 font-mono mt-0.5">
                      Rp {totalPendingPurchase.toLocaleString('id-ID')}
                    </div>
                    <p className="text-[11px] text-amber-700">Menunggu verifikasi nota &amp; foto fisik</p>
                  </div>
                </div>
              </div>
            );
          })()}

          <form onSubmit={handleSavePurchase} noValidate className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Form Details & Items (7 Cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
                Informasi Faktur &amp; Pemasok
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Nomor PO (Purchase Order) <span className="text-slate-400 font-normal">(Tahap 1)</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={poNumber}
                    onChange={(e) => setPoNumber(e.target.value)}
                    placeholder="PO-SPL-..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 font-mono focus:outline-none focus:border-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Nomor Nota / Surat Jalan Supplier <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 font-mono focus:outline-none focus:border-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Nama Supplier / Pemasok <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="Contoh: PT Distributor Sembako Indo"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                    Metode Pembayaran <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900"
                  >
                    <option value="CREDIT">KREDIT (Tempo / Utang Pemasok)</option>
                    <option value="CASH">KAS TUNAI</option>
                    <option value="BANK">TRANSFER BANK BRI</option>
                  </select>
                </div>

                {paymentMethod === 'CREDIT' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                      Jatuh Tempo Pembayaran <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Catatan Penerimaan <span className="text-slate-400 font-normal">(Opsional)</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Kondisi karton utuh, batch exp 2028"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-zinc-900"
                />
              </div>
            </div>

            {/* Line Items */}
            <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Daftar Barang Masuk (Line Items)
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Ketik nama barang baru langsung, atau pilih dari template barang gudang jika sudah ada
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsProductModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-all cursor-pointer"
                    title="Buka Manajemen Master Barang (Tambah/Edit/Hapus)"
                  >
                    <PackagePlus className="w-3.5 h-3.5 text-slate-600" />
                    <span>+ Kelola / Buat Master Barang</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white shadow-xs transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Baris</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 flex flex-col gap-3 shadow-2xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      {products.length > 0 && (
                        <div className="sm:col-span-5">
                          <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">
                            Template Gudang (Opsional)
                          </label>
                          <select
                            value={item.productId}
                            onChange={(e) => handleItemChange(idx, 'productId', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-200"
                          >
                            <option value="">-- Ketik Barang Baru --</option>
                            {products.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} (Stok: {p.current_stock})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className={products.length > 0 ? 'sm:col-span-5' : 'sm:col-span-9'}>
                        <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">
                          Nama Barang <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={item.productName}
                          onChange={(e) => handleItemChange(idx, 'productName', e.target.value)}
                          placeholder="Ketik nama barang masuk..."
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100"
                        />
                      </div>

                      <div className={products.length > 0 ? 'sm:col-span-2' : 'sm:col-span-3'}>
                        <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">Satuan</label>
                        <input
                          type="text"
                          value={item.unit}
                          onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
                          placeholder="pcs/kg"
                          className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-3">
                        <div className="sm:w-28">
                          <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">
                            Qty Masuk <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            required
                            value={item.quantity || ''}
                            onChange={(e) => handleItemChange(idx, 'quantity', e.target.value)}
                            placeholder="0"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 font-mono text-center font-bold"
                          />
                        </div>

                        <div className="sm:w-40">
                          <label className="block text-[10px] text-slate-400 font-semibold mb-0.5">
                            Biaya Satuan (Rp) <span className="text-rose-500">*</span>
                          </label>
                          <RupiahInput
                            value={item.unitCost}
                            onChange={(val) => handleItemChange(idx, 'unitCost', val)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 font-mono text-right"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-zinc-800">
                        <div className="sm:w-36 text-left sm:text-right">
                          <span className="block text-[10px] text-slate-400 font-semibold mb-0.5">Subtotal</span>
                          <span className="text-xs font-black text-slate-900 dark:text-zinc-100 font-mono">
                            Rp {((item.quantity || 0) * (item.unitCost || 0)).toLocaleString('id-ID')}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          disabled={items.length <= 1}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 disabled:opacity-30 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Total Nilai Pembelian:</span>
                <span className="text-lg font-bold text-zinc-900 dark:text-zinc-100 font-mono tabular-nums">
                  Rp {totalAmount.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Mandatory Dual Anti-Fraud Camera Verification */}
          <div className="lg:col-span-5 space-y-4">
            <div className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs space-y-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  Verifikasi Anti-Fraud Foto Ganda
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                  Wajib mengambil 2 foto live real-time: (1) Bukti Surat Jalan / Faktur &amp; (2) Kondisi Fisik Barang Tiba.
                </p>
              </div>

              {/* Photo 1: Receipt Photo */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950">
                <RealtimeCameraCapture
                  label="1. Foto Faktur / Nota Supplier"
                  userName={currentUser.name}
                  facingMode="environment"
                  value={receiptImage}
                  onCapture={(dataUrl) => setReceiptImage(dataUrl)}
                />
              </div>

              {/* Photo 2: Physical Arrived Goods */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950">
                <RealtimeCameraCapture
                  label="2. Foto Fisik Barang Tiba di Gudang"
                  userName={currentUser.name}
                  facingMode="environment"
                  value={goodsImage}
                  onCapture={(dataUrl) => setGoodsImage(dataUrl)}
                />
              </div>

              {isOwnerReadOnly ? (
                <div className="w-full py-3 px-4 rounded-xl font-semibold text-xs bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-center">
                  Mode Monitoring (Read-Only Owner): Input penerimaan supplier hanya dilakukan oleh role Admin Gudang.
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full py-3 px-4 rounded-xl font-bold text-xs bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
                >
                  <span>Simpan Nota Penerimaan &amp; Tambah Stok Langsung</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
          </form>
        </div>
      ) : (
        /* Tab 2: Stock Adjustment (Damaged / Expired Goods) */
        <div className="max-w-2xl mx-auto p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 shadow-xs space-y-5">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              Pencatatan Barang Rusak / Kedaluwarsa
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Otomatis mengurangi stok fisik dan memposting jurnal Beban Selisih Stok &amp; Kerusakan (5-104) vs Persediaan (1-104).
            </p>
          </div>

          <form onSubmit={handleSaveAdjustment} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Pilih Produk
              </label>
              <select
                value={adjProductId}
                onChange={(e) => setAdjProductId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-200"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — Stok Saat Ini: {p.current_stock} {p.unit} (HPP: Rp {p.cost_price.toLocaleString('id-ID')})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Jumlah Rusak / Expired
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={adjQuantity}
                  onChange={(e) => setAdjQuantity(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                  Estimasi Kerugian
                </label>
                <div className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-zinc-950 border border-rose-200 dark:border-zinc-800 text-xs font-mono text-rose-600 dark:text-rose-400 font-bold">
                  Rp{' '}
                  {(
                    (products.find((p) => p.id === adjProductId)?.cost_price || 0) * adjQuantity
                  ).toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300 mb-1">
                Alasan Penyesuaian
              </label>
              <input
                type="text"
                required
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="Contoh: Kemasan sobek saat bongkar muat / masa kadaluwarsa terlewati"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 text-xs text-slate-900 dark:text-zinc-100"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white shadow-md transition-all cursor-pointer"
            >
              Kurangi Stok &amp; Catat Jurnal Beban Kerusakan
            </button>
          </form>
        </div>
      )}

      {/* Master Product Management Modal (Full CRUD: Create, Read, Update, Delete) */}
      <ProductManagementModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        currentUser={currentUser}
        onProductsChanged={() => {
          const fresh = mockDatabaseService.getProducts();
          setProducts(fresh);
        }}
      />
    </div>
  );
};
