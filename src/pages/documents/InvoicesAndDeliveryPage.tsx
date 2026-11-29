import React, { useState } from 'react';
import {
  FileText,
  Truck,
  Printer,
  Search,
  CheckCircle2,
  Clock,
  Plus,
  ArrowRight,
  Filter,
  DollarSign,
  AlertCircle,
  ExternalLink,
  Edit,
  Lock,
  Unlock,
  Check,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { User, Sale, DeliveryOrder, Product } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { DocumentPrintModal } from '../../components/documents/DocumentPrintModal';

interface InvoicesAndDeliveryPageProps {
  currentUser: User;
  initialTab?: 'invoices' | 'deliveries';
}

export const InvoicesAndDeliveryPage: React.FC<InvoicesAndDeliveryPageProps> = ({
  currentUser,
  initialTab = 'invoices',
}) => {
  const [activeTab, setActiveTab] = useState<'invoices' | 'deliveries'>(initialTab);
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<'ALL' | 'PAID' | 'UNPAID'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [sales, setSales] = useState<Sale[]>(() => mockDatabaseService.getSales());
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>(() =>
    mockDatabaseService.getDeliveryOrders()
  );
  const products = mockDatabaseService.getProducts();

  // Print modal state
  const [selectedPrintType, setSelectedPrintType] = useState<'INVOICE' | 'DELIVERY_ORDER' | null>(null);
  const [activeSaleForPrint, setActiveSaleForPrint] = useState<Sale | null>(null);
  const [activeDOForPrint, setActiveDOForPrint] = useState<DeliveryOrder | null>(null);

  // New Delivery Order modal state (From existing invoice)
  const [isCreateDOModalOpen, setIsCreateDOModalOpen] = useState(false);
  const [targetSaleForDO, setTargetSaleForDO] = useState<Sale | null>(null);

  // Standalone Early DO modal state (Dibuat Lebih Awal tanpa menunggu nota/stok)
  const [isStandaloneDOModalOpen, setIsStandaloneDOModalOpen] = useState(false);
  const [standaloneCustomerName, setStandaloneCustomerName] = useState('Grosir Berkah Jaya Banjarnegara');
  const [standaloneCustomerPhone, setStandaloneCustomerPhone] = useState('0812-3456-7890');
  const [standaloneShippingAddress, setStandaloneShippingAddress] = useState('Jl. Raya Purwareja Klampok No. 25, Banjarnegara');
  const [standaloneDriverName, setStandaloneDriverName] = useState('Sodik (Sopir Truk SCS)');
  const [standaloneVehicleNumber, setStandaloneVehicleNumber] = useState('R-8921-DA');
  const [standaloneItems, setStandaloneItems] = useState<Array<{
    productId: string;
    productName: string;
    quantity: number;
    unit: string;
    notes?: string;
  }>>([
    {
      productId: products[0]?.id || 'prd-1',
      productName: products[0]?.name || 'Minyak Goreng Sania 2L',
      quantity: 10,
      unit: products[0]?.unit || 'pouch',
      notes: 'Muat kirim segera armada pagi',
    },
  ]);

  // Revision DO modal state
  const [isRevisionModalOpen, setIsRevisionModalOpen] = useState(false);
  const [revisionSearchCode, setRevisionSearchCode] = useState('');
  const [selectedDOForRevision, setSelectedDOForRevision] = useState<DeliveryOrder | null>(null);
  const [revisionCustomerName, setRevisionCustomerName] = useState('');
  const [revisionCustomerPhone, setRevisionCustomerPhone] = useState('');
  const [revisionShippingAddress, setRevisionShippingAddress] = useState('');
  const [revisionDriverName, setRevisionDriverName] = useState('');
  const [revisionVehicleNumber, setRevisionVehicleNumber] = useState('');
  const [revisionDeliveryDate, setRevisionDeliveryDate] = useState('');
  const [revisionNotes, setRevisionNotes] = useState('');
  const [revisionItems, setRevisionItems] = useState<Array<{
    product_id: string;
    product_name: string;
    quantity: number;
    unit: string;
    notes?: string;
  }>>([]);
  const [revisionSuccessMessage, setRevisionSuccessMessage] = useState<string | null>(null);

  // Standard DO creation fields
  const [driverName, setDriverName] = useState('Bambang (Sopir Internal)');
  const [vehicleNumber, setVehicleNumber] = useState('R-4890-DA');
  const [shippingAddress, setShippingAddress] = useState('Jl. Raya Klampok No. 12, Banjarnegara');

  const filteredSales = sales.filter((s) => {
    const matchesQuery =
      s.receipt_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.customer_name && s.customer_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const isPaid = s.payment_status === 'PAID' || (s.paid_amount >= s.grand_total && s.payment_method !== 'CREDIT');
    if (invoiceStatusFilter === 'PAID') return matchesQuery && isPaid;
    if (invoiceStatusFilter === 'UNPAID') return matchesQuery && !isPaid;
    return matchesQuery;
  });

  const filteredDOs = deliveryOrders.filter((d) => {
    return (
      d.do_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.sale_receipt_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.customer_name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  const handleOpenPrintInvoice = (sale: Sale) => {
    // Kuncian Invoice: Cek apakah invoice terkunci karena nota belum masuk
    if (sale.is_invoice_locked) {
      alert('KUNCIAN INVOICE: Faktur Penjualan ini terkunci dan tidak dapat diterbitkan/dicetak karena Nota fisik/pembelian supplier belum diproses ke dalam sistem.');
      return;
    }
    setActiveSaleForPrint(sale);
    setSelectedPrintType('INVOICE');
  };

  const handleOpenPrintDO = (doItem: DeliveryOrder) => {
    setActiveDOForPrint(doItem);
    setSelectedPrintType('DELIVERY_ORDER');
  };

  const handleToggleMarkPaid = (sale: Sale) => {
    const currentIsPaid = sale.payment_status === 'PAID';
    const nextStatus = currentIsPaid ? 'UNPAID' : 'PAID';
    mockDatabaseService.updateSalePaymentStatus(sale.id, nextStatus);
    setSales(mockDatabaseService.getSales());
  };

  const handleToggleInvoiceLock = (saleId: string) => {
    const updated = sales.map((s) => {
      if (s.id === saleId) {
        const nextState = !s.is_invoice_locked;
        return {
          ...s,
          is_invoice_locked: nextState,
          receipt_note_entered: !nextState,
        };
      }
      return s;
    });
    setSales(updated);
    // save in localStorage
    try {
      localStorage.setItem('SIMAK_ENTERPRISE_DB_SALES', JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  // 1. Create DO from existing Sale
  const handleCreateNewDO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSaleForDO) return;

    const newDO = mockDatabaseService.createDeliveryOrder({
      saleId: targetSaleForDO.id,
      saleReceiptNumber: targetSaleForDO.receipt_number,
      customerName: targetSaleForDO.customer_name || 'Pelanggan Toko',
      customerPhone: targetSaleForDO.customer_phone,
      shippingAddress: shippingAddress,
      driverName: driverName,
      vehicleNumber: vehicleNumber,
      deliveryDate: new Date().toISOString().split('T')[0],
      items: targetSaleForDO.items.map((i) => {
        const prod = products.find((p) => p.id === i.product_id);
        return {
          product_id: i.product_id,
          product_name: i.product_name,
          quantity: i.quantity,
          unit: prod ? prod.unit : 'pcs',
        };
      }),
    });

    setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
    setIsCreateDOModalOpen(false);
    handleOpenPrintDO(newDO);
  };

  // 2. Create Standalone Early DO (Dibuat Lebih Awal Tanpa Menunggu Stok/Nota)
  const handleCreateStandaloneDO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!standaloneCustomerName.trim()) {
      alert('Nama pelanggan / penerima wajib diisi');
      return;
    }

    const newDO = mockDatabaseService.createDeliveryOrder({
      customerName: standaloneCustomerName,
      customerPhone: standaloneCustomerPhone,
      shippingAddress: standaloneShippingAddress,
      driverName: standaloneDriverName,
      vehicleNumber: standaloneVehicleNumber,
      deliveryDate: new Date().toISOString().split('T')[0],
      isStandalone: true,
      notes: 'Surat Jalan Mandiri (Diterbitkan Lebih Awal Sebelum Input Nota/Stok)',
      items: standaloneItems.map((item) => ({
        product_id: item.productId,
        product_name: item.productName,
        quantity: Number(item.quantity) || 1,
        unit: item.unit,
        notes: item.notes,
      })),
    });

    setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
    setIsStandaloneDOModalOpen(false);
    handleOpenPrintDO(newDO);
  };

  // 3. DO Revision Logic (Cari otomatis dari Kode / No SJ)
  const handleSearchDOForRevision = (code: string) => {
    setRevisionSearchCode(code);
    setRevisionSuccessMessage(null);
    if (!code.trim()) {
      setSelectedDOForRevision(null);
      return;
    }

    const found = deliveryOrders.find(
      (d) => d.do_number.toLowerCase().includes(code.trim().toLowerCase())
    );

    if (found) {
      setSelectedDOForRevision(found);
      setRevisionCustomerName(found.customer_name);
      setRevisionCustomerPhone(found.customer_phone || '');
      setRevisionShippingAddress(found.shipping_address);
      setRevisionDriverName(found.driver_name || '');
      setRevisionVehicleNumber(found.vehicle_number || '');
      setRevisionDeliveryDate(found.delivery_date);
      setRevisionNotes(found.notes || '');
      setRevisionItems([...found.items]);
    } else {
      setSelectedDOForRevision(null);
    }
  };

  const handleOpenRevisionModalWithDO = (d: DeliveryOrder) => {
    setSelectedDOForRevision(d);
    setRevisionSearchCode(d.do_number);
    setRevisionCustomerName(d.customer_name);
    setRevisionCustomerPhone(d.customer_phone || '');
    setRevisionShippingAddress(d.shipping_address);
    setRevisionDriverName(d.driver_name || '');
    setRevisionVehicleNumber(d.vehicle_number || '');
    setRevisionDeliveryDate(d.delivery_date);
    setRevisionNotes(d.notes || '');
    setRevisionItems([...d.items]);
    setRevisionSuccessMessage(null);
    setIsRevisionModalOpen(true);
  };

  const handleSaveRevisionDO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDOForRevision) return;

    const updated = mockDatabaseService.updateDeliveryOrder(selectedDOForRevision.do_number, {
      customerName: revisionCustomerName,
      customerPhone: revisionCustomerPhone,
      shippingAddress: revisionShippingAddress,
      driverName: revisionDriverName,
      vehicleNumber: revisionVehicleNumber,
      deliveryDate: revisionDeliveryDate,
      notes: revisionNotes,
      items: revisionItems,
    });

    if (updated) {
      setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
      setRevisionSuccessMessage(`Surat Jalan ${updated.do_number} berhasil direvisi (Revisi ke-${updated.revision_count || 1}). Data otomatis diperbarui.`);
      setSelectedDOForRevision(updated);
    }
  };

  // Demo Generator: if sales is empty, allow 1-click generate demo invoices so user can test immediate printing
  const handleGenerateSampleInvoices = () => {
    const sampleProducts = mockDatabaseService.getProducts();
    if (sampleProducts.length === 0) {
      alert('Tambahkan barang master data terlebih dahulu!');
      return;
    }

    // 1. Invoice LUNAS Cash (Nota Sudah Masuk)
    mockDatabaseService.createSale({
      items: [{ product: sampleProducts[0], quantity: 5 }],
      paymentMethod: 'CASH',
      paidAmount: sampleProducts[0].selling_price * 5,
      user: currentUser,
      customerName: 'Toko Berkah Jaya (Banjarnegara)',
      customerPhone: '0813-9988-7766',
      customerAddress: 'Pasar Kota Banjarnegara Kios B-14',
    } as any);

    // 2. Invoice TEMPO (TERKUNCI: Nota Supplier Belum Masuk ke Sistem)
    const tempoSale = mockDatabaseService.createSale({
      items: [{ product: sampleProducts[0], quantity: 10 }],
      paymentMethod: 'CREDIT',
      paidAmount: 0,
      user: currentUser,
      customerName: 'Grosir Sembako Rejeki (Klampok)',
      customerPhone: '0857-1122-3344',
      customerAddress: 'Jl. Raya Purwareja Klampok No. 88',
      dueDate: '2026-12-15',
    } as any);

    // Tandai tempoSale ini TERKUNCI karena nota fisik belum diproses
    const allSales = mockDatabaseService.getSales();
    const target = allSales.find((s) => s.id === tempoSale.id);
    if (target) {
      target.is_invoice_locked = true;
      target.receipt_note_entered = false;
      try {
        localStorage.setItem('SIMAK_ENTERPRISE_DB_SALES', JSON.stringify(allSales));
      } catch {
        // ignore
      }
    }

    // Create Surat Jalan Awal for the tempoSale
    mockDatabaseService.createDeliveryOrder({
      saleId: tempoSale.id,
      saleReceiptNumber: tempoSale.receipt_number,
      customerName: 'Grosir Sembako Rejeki (Klampok)',
      customerPhone: '0857-1122-3344',
      shippingAddress: 'Jl. Raya Purwareja Klampok No. 88, Banjarnegara',
      driverName: 'Pak Yanto (Ekspedisi Truk SCS)',
      vehicleNumber: 'R-8890-EA',
      deliveryDate: new Date().toISOString().split('T')[0],
      items: tempoSale.items.map((i) => ({
        product_id: i.product_id,
        product_name: i.product_name,
        quantity: i.quantity,
        unit: 'karung/dus',
      })),
    });

    setSales(mockDatabaseService.getSales());
    setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
  };

  return (
    <div className="space-y-6 text-slate-800">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-teal-600" />
            Dokumen Faktur &amp; Surat Jalan (PDF Resmi A4)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Unduh &amp; cetak Faktur Penjualan (Lunas/Tempo) serta Surat Jalan Ekspedisi fisik dengan alur mandiri, revisi otomatis, &amp; kuncian invoice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tombol Terbitkan SJ Mandiri Lebih Awal */}
          <button
            type="button"
            onClick={() => setIsStandaloneDOModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Truck className="w-4 h-4" />
            <span>+ Buat Surat Jalan Lebih Awal</span>
          </button>

          {/* Tombol Menu Revisi SJ */}
          <button
            type="button"
            onClick={() => {
              setIsRevisionModalOpen(true);
              setRevisionSearchCode('');
              setSelectedDOForRevision(null);
            }}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-lime-600" />
            <span>Fitur Revisi SJ</span>
          </button>

          {sales.length === 0 && (
            <button
              type="button"
              onClick={handleGenerateSampleInvoices}
              className="px-3 py-1.5 rounded-xl bg-lime-100 hover:bg-lime-200 text-lime-900 border border-lime-300 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Isi Contoh Faktur &amp; SJ</span>
            </button>
          )}

          {/* Tab Switcher */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('invoices')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'invoices'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Faktur Penjualan (Invoice)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('deliveries')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'deliveries'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Truck className="w-3.5 h-3.5" />
              <span>Surat Jalan Pengiriman (DO)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              activeTab === 'invoices'
                ? 'Cari No. Faktur / Nama Pembeli...'
                : 'Cari No. Surat Jalan / No. Faktur...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-lime-500 transition-colors"
          />
        </div>

        {activeTab === 'invoices' && (
          <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
            <span className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
              <Filter className="w-3 h-3" /> Filter Status:
            </span>
            <div className="p-0.5 rounded-xl bg-slate-100 border border-slate-200 flex">
              {(['ALL', 'PAID', 'UNPAID'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setInvoiceStatusFilter(mode)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    invoiceStatusFilter === mode
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {mode === 'ALL' ? 'Semua' : mode === 'PAID' ? 'Lunas' : 'Belum Lunas / Tempo'}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Tab 1: Daftar Faktur Penjualan (Invoices) */}
      {activeTab === 'invoices' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">No. Faktur</th>
                  <th className="p-3">Tanggal &amp; Kasir</th>
                  <th className="p-3">Pelanggan / Toko</th>
                  <th className="p-3 text-right">Total Nilai</th>
                  <th className="p-3 text-center">Status Pembayaran</th>
                  <th className="p-3 text-center">Kuncian Nota Invoice</th>
                  <th className="p-3 text-center">Aksi Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      Tidak ada transaksi faktur yang cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredSales.map((s) => {
                    const isPaid =
                      s.payment_status === 'PAID' ||
                      (s.paid_amount >= s.grand_total && s.payment_method !== 'CREDIT');
                    const isLocked = Boolean(s.is_invoice_locked);

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-mono font-bold text-slate-900">{s.receipt_number}</td>
                        <td className="p-3">
                          <div className="text-slate-800 font-medium">
                            {new Date(s.created_at).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </div>
                          <div className="text-[10px] text-slate-400">{s.cashier_name || 'Kasir'}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-slate-900">{s.customer_name || 'Pelanggan Umum'}</div>
                          <div className="text-[10px] text-slate-500">{s.customer_phone || '-'}</div>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900">
                          Rp {s.grand_total.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3 text-center">
                          <div className="inline-flex flex-col items-center gap-1">
                            {isPaid ? (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                LUNAS
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                                TEMPO / BELUM LUNAS
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleMarkPaid(s)}
                              className="text-[9px] text-slate-400 hover:text-slate-700 underline cursor-pointer"
                            >
                              Ubah status
                            </button>
                          </div>
                        </td>

                        {/* Status Kuncian Penerbitan Invoice */}
                        <td className="p-3 text-center">
                          {isLocked ? (
                            <div className="inline-flex flex-col items-center gap-1">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-700 border border-amber-300 flex items-center gap-1">
                                <Lock className="w-3 h-3 text-amber-600" />
                                <span>TERKUNCI (Nota Belum Masuk)</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleInvoiceLock(s.id)}
                                className="text-[9px] text-blue-600 hover:text-blue-800 underline cursor-pointer"
                                title="Klik untuk konfirmasi bahwa nota fisik telah masuk sistem"
                              >
                                [Buka Kunci: Nota Masuk]
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex flex-col items-center gap-1">
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                <Unlock className="w-3 h-3 text-emerald-600" />
                                <span>Siap Terbit</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleToggleInvoiceLock(s.id)}
                                className="text-[9px] text-slate-400 hover:text-slate-600 underline cursor-pointer"
                              >
                                [Kunci Invoice]
                              </button>
                            </div>
                          )}
                        </td>

                        <td className="p-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            {/* Cetak Invoice Button (Disabled jika terkunci) */}
                            <button
                              type="button"
                              onClick={() => handleOpenPrintInvoice(s)}
                              disabled={isLocked}
                              className={`px-2.5 py-1 rounded-lg font-medium text-xs flex items-center gap-1 transition-all ${
                                isLocked
                                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                                  : 'bg-slate-900 hover:bg-slate-800 text-white shadow-2xs cursor-pointer'
                              }`}
                              title={
                                isLocked
                                  ? 'Terkunci: Invoice belum bisa diterbitkan sebelum nota masuk dan diproses di sistem'
                                  : 'Cetak Faktur Penjualan Resmi A4'
                              }
                            >
                              {isLocked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Printer className="w-3.5 h-3.5" />}
                              <span>{isLocked ? 'Invoice Terkunci' : 'Cetak Faktur'}</span>
                            </button>

                            {/* Tombol Buat DO dari faktur ini */}
                            <button
                              type="button"
                              onClick={() => {
                                setTargetSaleForDO(s);
                                if (s.customer_address) setShippingAddress(s.customer_address);
                                setIsCreateDOModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium text-xs flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                              title="Terbitkan Surat Jalan dari Faktur ini"
                            >
                              <Truck className="w-3.5 h-3.5 text-teal-600" />
                              <span>+ Buat DO</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Daftar Surat Jalan (Delivery Orders) */}
      {activeTab === 'deliveries' && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">No. Surat Jalan</th>
                  <th className="p-3">Tipe SJ &amp; Ref. Faktur</th>
                  <th className="p-3">Penerima &amp; Tujuan Kirim</th>
                  <th className="p-3">Sopir / Nopol</th>
                  <th className="p-3">Tanggal Kirim</th>
                  <th className="p-3">Status &amp; Revisi</th>
                  <th className="p-3 text-center">Aksi Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDOs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      Belum ada Surat Jalan (Delivery Order) yang diterbitkan. Anda bisa menerbitkannya langsung menggunakan tombol "+ Buat Surat Jalan Lebih Awal".
                    </td>
                  </tr>
                ) : (
                  filteredDOs.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-mono font-bold text-teal-700 flex items-center gap-1.5">
                        <Truck className="w-3.5 h-3.5 text-teal-600" />
                        {d.do_number}
                      </td>
                      <td className="p-3">
                        <div className="font-mono text-slate-700 font-medium">{d.sale_receipt_number}</div>
                        {d.is_standalone && (
                          <span className="inline-block px-1.5 py-0.2 rounded text-[9px] font-bold bg-lime-100 text-lime-800 border border-lime-300 mt-0.5">
                            SJ Dibuat Lebih Awal (Mandiri)
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-900">{d.customer_name}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-xs">
                          {d.shipping_address}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="font-medium text-slate-800">{d.driver_name || '-'}</div>
                        <div className="text-[10px] font-mono text-slate-400">{d.vehicle_number || '-'}</div>
                      </td>
                      <td className="p-3 text-slate-600">{d.delivery_date}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-700 border border-teal-200">
                          {d.status}
                        </span>
                        {d.revision_count ? (
                          <div className="text-[9px] text-amber-700 font-semibold mt-1">
                            Rev #{d.revision_count}
                          </div>
                        ) : null}
                      </td>
                      <td className="p-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenPrintDO(d)}
                            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Cetak DO</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenRevisionModalWithDO(d)}
                            className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                            title="Revisi data Surat Jalan ini"
                          >
                            <Edit className="w-3.5 h-3.5 text-lime-600" />
                            <span>Revisi</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 1: BUAT SURAT JALAN MANDIRI / LEBIH AWAL
          (Bisa Dibuat Langsung Tanpa Menunggu Stok / Nota Masuk)
         ========================================================= */}
      {isStandaloneDOModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Truck className="w-4 h-4 text-lime-600" />
                  Terbitkan Surat Jalan Lebih Awal (Mandiri)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Dapat diterbitkan langsung tanpa menunggu stok/nota supplier masuk sistem.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsStandaloneDOModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateStandaloneDO} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nama Toko / Penerima:</label>
                  <input
                    type="text"
                    required
                    value={standaloneCustomerName}
                    onChange={(e) => setStandaloneCustomerName(e.target.value)}
                    placeholder="Nama pelanggan..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">No. HP / Telepon Penerima:</label>
                  <input
                    type="text"
                    value={standaloneCustomerPhone}
                    onChange={(e) => setStandaloneCustomerPhone(e.target.value)}
                    placeholder="0813-XXXX-XXXX"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Alamat Lengkap Pengiriman:</label>
                <textarea
                  rows={2}
                  required
                  value={standaloneShippingAddress}
                  onChange={(e) => setStandaloneShippingAddress(e.target.value)}
                  placeholder="Alamat tujuan kirim armada ekspedisi..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nama Sopir / Armada:</label>
                  <input
                    type="text"
                    required
                    value={standaloneDriverName}
                    onChange={(e) => setStandaloneDriverName(e.target.value)}
                    placeholder="Contoh: Sodik / Bambang"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">No. Polisi Truk / Pick Up:</label>
                  <input
                    type="text"
                    required
                    value={standaloneVehicleNumber}
                    onChange={(e) => setStandaloneVehicleNumber(e.target.value)}
                    placeholder="Contoh: R-8921-DA"
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              {/* Items List */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-slate-700 font-semibold mb-2">
                  Daftar Muatan Barang Fisik yang Dibawa Armada:
                </label>
                <div className="space-y-2">
                  {standaloneItems.map((item, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                      <div className="flex-1">
                        <select
                          value={item.productId}
                          onChange={(e) => {
                            const p = products.find((x) => x.id === e.target.value);
                            const updated = [...standaloneItems];
                            updated[idx].productId = e.target.value;
                            if (p) {
                              updated[idx].productName = p.name;
                              updated[idx].unit = p.unit;
                            }
                            setStandaloneItems(updated);
                          }}
                          className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.unit})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="w-20">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => {
                            const updated = [...standaloneItems];
                            updated[idx].quantity = Number(e.target.value) || 1;
                            setStandaloneItems(updated);
                          }}
                          className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-center font-bold"
                        />
                      </div>
                      <div className="w-16 text-slate-500 font-medium text-[11px]">
                        {item.unit}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const firstProd = products[0];
                    setStandaloneItems([
                      ...standaloneItems,
                      {
                        productId: firstProd?.id || 'prd-custom',
                        productName: firstProd?.name || 'Item Tambahan',
                        quantity: 1,
                        unit: firstProd?.unit || 'pcs',
                        notes: '',
                      },
                    ]);
                  }}
                  className="mt-2 text-[11px] text-teal-700 hover:text-teal-900 font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Baris Barang Muatan</span>
                </button>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsStandaloneDOModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lime-500 hover:bg-lime-400 text-slate-950 font-bold shadow-xs cursor-pointer"
                >
                  Terbitkan &amp; Cetak Surat Jalan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: FITUR REVISI SURAT JALAN (SJ)
          (Menarik data otomatis berdasarkan Kode / No SJ)
         ========================================================= */}
      {isRevisionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-lime-600" />
                  Fitur Revisi Surat Jalan (SJ)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tarik data otomatis berdasarkan Kode / Nomor SJ yang sudah tersimpan di sistem.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRevisionModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                &times;
              </button>
            </div>

            {/* Input Pencarian No SJ */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Ketik atau Pilih Nomor Surat Jalan (SJ):
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={revisionSearchCode}
                    onChange={(e) => handleSearchDOForRevision(e.target.value)}
                    placeholder="Contoh: SJ-SCS-924865 atau ketik kode..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-slate-800"
                  />
                </div>
                {deliveryOrders.length > 0 && (
                  <select
                    onChange={(e) => handleSearchDOForRevision(e.target.value)}
                    className="px-2 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium"
                  >
                    <option value="">Pilih dari List SJ...</option>
                    {deliveryOrders.map((d) => (
                      <option key={d.id} value={d.do_number}>
                        {d.do_number} - {d.customer_name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {revisionSuccessMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{revisionSuccessMessage}</span>
              </div>
            )}

            {/* Form Edit Data Revisi jika SJ Ditemukan */}
            {selectedDOForRevision ? (
              <form onSubmit={handleSaveRevisionDO} className="space-y-3.5 text-xs pt-1">
                <div className="p-2.5 rounded-xl bg-teal-50/60 border border-teal-200/60 flex items-center justify-between">
                  <div className="font-mono text-teal-800 font-bold">
                    Target: {selectedDOForRevision.do_number}
                  </div>
                  <div className="text-[11px] text-teal-700">
                    Ref: {selectedDOForRevision.sale_receipt_number}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Nama Toko / Penerima:</label>
                    <input
                      type="text"
                      required
                      value={revisionCustomerName}
                      onChange={(e) => setRevisionCustomerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">No. HP Penerima:</label>
                    <input
                      type="text"
                      value={revisionCustomerPhone}
                      onChange={(e) => setRevisionCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Alamat Tujuan Pengiriman:</label>
                  <textarea
                    rows={2}
                    required
                    value={revisionShippingAddress}
                    onChange={(e) => setRevisionShippingAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Sopir Armada:</label>
                    <input
                      type="text"
                      required
                      value={revisionDriverName}
                      onChange={(e) => setRevisionDriverName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">No. Polisi Armada:</label>
                    <input
                      type="text"
                      required
                      value={revisionVehicleNumber}
                      onChange={(e) => setRevisionVehicleNumber(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:outline-none focus:border-slate-800"
                    />
                  </div>
                </div>

                {/* Edit Items in Revision */}
                <div className="pt-2 border-t border-slate-100">
                  <label className="block text-slate-700 font-semibold mb-2">
                    Koreksi Kuantitas &amp; Muatan Barang (Revisi):
                  </label>
                  <div className="space-y-2">
                    {revisionItems.map((item, idx) => (
                      <div key={idx} className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                        <div className="flex-1 font-semibold text-slate-800">
                          {item.product_name}
                        </div>
                        <div className="w-20">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => {
                              const updated = [...revisionItems];
                              updated[idx].quantity = Number(e.target.value) || 1;
                              setRevisionItems(updated);
                            }}
                            className="w-full px-2 py-1 rounded-lg bg-white border border-slate-200 text-xs text-center font-bold"
                          />
                        </div>
                        <div className="w-16 text-slate-500 font-medium text-[11px]">
                          {item.unit}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleOpenPrintDO(selectedDOForRevision)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak Preview</span>
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold shadow-xs cursor-pointer flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5 text-lime-400" />
                    <span>Simpan Perubahan Revisi SJ</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                Masukkan atau pilih Nomor Surat Jalan di atas untuk menarik data otomatis.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Terbitkan Surat Jalan Baru dari Faktur */}
      {isCreateDOModalOpen && targetSaleForDO && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Truck className="w-4 h-4 text-teal-600" />
                Terbitkan Surat Jalan (DO)
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateDOModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleCreateNewDO} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">Ref. Faktur:</label>
                <input
                  type="text"
                  disabled
                  value={`${targetSaleForDO.receipt_number} • ${targetSaleForDO.customer_name || 'Pelanggan Toko'}`}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-medium"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Nama Sopir / Kurir:</label>
                <input
                  type="text"
                  required
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Nama sopir pengantar..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">No. Polisi Kendaraan:</label>
                <input
                  type="text"
                  required
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="Contoh: R-1234-DA..."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div>
                <label className="block text-slate-600 font-semibold mb-1">Alamat Tujuan Pengiriman:</label>
                <textarea
                  rows={2}
                  required
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateDOModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold shadow-xs cursor-pointer"
                >
                  Terbitkan &amp; Cetak DO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Standalone Printable Modal */}
      {selectedPrintType && (
        <DocumentPrintModal
          type={selectedPrintType}
          sale={activeSaleForPrint}
          deliveryOrder={activeDOForPrint}
          onClose={() => {
            setSelectedPrintType(null);
            setActiveSaleForPrint(null);
            setActiveDOForPrint(null);
          }}
        />
      )}
    </div>
  );
};
