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
  Camera,
} from 'lucide-react';
import { User, Sale, DeliveryOrder, DeliveryComplaint, KitchenOrder } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { DocumentPrintModal } from '../../components/documents/DocumentPrintModal';
import { RealtimeCameraCapture } from '../../components/camera/RealtimeCameraCapture';
import { RupiahInput } from '../../components/common/RupiahInput';
import { isDistributorUser } from '../../components/layout/AppSidebar';

interface InvoicesAndDeliveryPageProps {
  currentUser: User;
  initialTab?: 'invoices' | 'deliveries' | 'kitchen-orders';
}

export const InvoicesAndDeliveryPage: React.FC<InvoicesAndDeliveryPageProps> = ({
  currentUser,
  initialTab = 'invoices',
}) => {
  const isDistributor = isDistributorUser(currentUser);
  const [activeTab, setActiveTab] = useState<'invoices' | 'deliveries' | 'kitchen-orders'>(
    isDistributor ? 'deliveries' : initialTab
  );
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState<'ALL' | 'PAID' | 'UNPAID'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [sales, setSales] = useState<Sale[]>(() => mockDatabaseService.getSales());
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrder[]>(() =>
    mockDatabaseService.getDeliveryOrders()
  );
  const [kitchenOrders, setKitchenOrders] = useState<KitchenOrder[]>(() =>
    mockDatabaseService.getKitchenOrders()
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

  // Arrival Photo (Barang Sampai) modal state
  const [activeDOForArrival, setActiveDOForArrival] = useState<DeliveryOrder | null>(null);
  const [arrivalPhotoUrl, setArrivalPhotoUrl] = useState('');

  // Field Complaint (Form Keluhan Lapangan) modal state
  const [activeDOForComplaint, setActiveDOForComplaint] = useState<DeliveryOrder | null>(null);
  const [complaintIssueType, setComplaintIssueType] = useState<DeliveryComplaint['issue_type']>('KURANG');
  const [complaintItemName, setComplaintItemName] = useState('');
  const [complaintQtyAffected, setComplaintQtyAffected] = useState<number>(1);
  const [complaintDescription, setComplaintDescription] = useState('');
  const [complaintPhotoUrl, setComplaintPhotoUrl] = useState('');

  // B2B Invoice Creation Modal state (Mark-Up Dapur MBG)
  const [isB2BInvoiceModalOpen, setIsB2BInvoiceModalOpen] = useState(false);
  const [b2bCustomerName, setB2BCustomerName] = useState('Dapur MBG Banjarnegara');
  const [b2bCustomerPhone, setB2BCustomerPhone] = useState('0812-3456-7890');
  const [b2bCustomerAddress, setB2BCustomerAddress] = useState('Banjarnegara, Jawa Tengah');
  const [b2bPaymentMethod, setB2BPaymentMethod] = useState<'CASH' | 'QRIS' | 'CREDIT'>('CREDIT');
  const [b2bDueDate, setB2BDueDate] = useState('2026-12-15');
  const [b2bNotes, setB2BNotes] = useState('');
  const [b2bLinkedKitchenOrderId, setB2BLinkedKitchenOrderId] = useState<string | null>(null);
  const [b2bItems, setB2BItems] = useState<Array<{ productId: string; quantity: number; unitPrice: number }>>(() => [
    {
      productId: products[0]?.id || '',
      quantity: 10,
      unitPrice: products[0]?.selling_price || 0,
    },
  ]);

  // Kitchen Weekly Order (Pesanan Dapur MBG) Modal state
  const [isKitchenOrderModalOpen, setIsKitchenOrderModalOpen] = useState(false);
  const [koKitchenName, setKoKitchenName] = useState('Dapur MBG Banjarnegara 01');
  const [koKitchenPhone, setKoKitchenPhone] = useState('0812-3456-7890');
  const [koKitchenAddress, setKoKitchenAddress] = useState('Jl. Raya Banjarnegara');
  const [koWeekLabel, setKoWeekLabel] = useState('Minggu 1 - Des 2026');
  const [koTargetDate, setKoTargetDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [koNotes, setKoNotes] = useState('');
  const [koItems, setKoItems] = useState<Array<{ productId: string; quantity: number; sellingPrice: number }>>(() => [
    {
      productId: products[0]?.id || '',
      quantity: 10,
      sellingPrice: products[0]?.selling_price || 0,
    },
  ]);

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
            {isDistributor
              ? 'Pengiriman Lapangan: Foto Barang Sampai & Retur'
              : 'Dokumen Faktur & Surat Jalan (PDF Resmi A4)'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isDistributor
              ? 'Ambil foto bukti barang sampai di Dapur MBG dan laporkan retur / keluhan barang dari lapangan.'
              : 'Unduh & cetak Faktur Penjualan (Lunas/Tempo) serta Surat Jalan Ekspedisi fisik dengan alur mandiri, revisi otomatis, & kuncian invoice.'}
          </p>
        </div>

        {!isDistributor && (
        <div className="flex flex-wrap items-center gap-2">
          {/* Tombol Buat Invoice Dapur (B2B Mark-Up) */}
          <button
            type="button"
            onClick={() => {
              setB2BLinkedKitchenOrderId(null);
              setIsB2BInvoiceModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-lime-400" />
            <span>Buat Invoice Dapur</span>
          </button>

          {/* Tombol Catat Pesanan Dapur MBG */}
          <button
            type="button"
            onClick={() => setIsKitchenOrderModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-lime-600" />
            <span>Pesanan Dapur MBG</span>
          </button>

          {/* Tombol Terbitkan SJ Mandiri Lebih Awal */}
          <button
            type="button"
            onClick={() => setIsStandaloneDOModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Truck className="w-4 h-4" />
            <span>Buat Surat Jalan</span>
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
            <button
              type="button"
              onClick={() => setActiveTab('kitchen-orders')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'kitchen-orders'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Pesanan Dapur MBG ({kitchenOrders.length})</span>
            </button>
          </div>
        </div>
        )}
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
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                            d.status === 'DELIVERED'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-teal-50 text-teal-700 border-teal-200'
                          }`}
                        >
                          {d.status === 'DELIVERED' ? 'SAMPAI (DELIVERED)' : d.status}
                        </span>
                        {d.revision_count ? (
                          <div className="text-[9px] text-amber-700 font-semibold mt-1">
                            Rev #{d.revision_count}
                          </div>
                        ) : null}
                        {(d.complaints?.length || 0) > 0 && (
                          <div className="text-[9px] text-rose-700 font-bold mt-1">
                            {d.complaints!.length} Keluhan Dapur
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                          {!isDistributor && (
                            <button
                              type="button"
                              onClick={() => handleOpenPrintDO(d)}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak DO</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setActiveDOForArrival(d);
                              setArrivalPhotoUrl(d.delivery_photo_url || '');
                            }}
                            className={`px-2.5 py-1 rounded-lg border font-semibold text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer ${
                              d.status === 'DELIVERED'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                                : 'bg-lime-400 border-lime-500 text-lime-950 hover:bg-lime-500'
                            }`}
                            title="Konfirmasi barang sampai & foto bukti di lokasi Dapur MBG"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>{d.status === 'DELIVERED' ? 'Foto Sampai' : 'Barang Sampai'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveDOForComplaint(d);
                              setComplaintIssueType('KURANG');
                              setComplaintItemName(d.items[0]?.product_name || '');
                              setComplaintQtyAffected(1);
                              setComplaintDescription('');
                              setComplaintPhotoUrl('');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                            title="Isi Form Keluhan / Retur Pengiriman"
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Retur / Keluhan{(d.complaints?.length || 0) > 0 ? ` (${d.complaints!.length})` : ''}</span>
                          </button>

                          {!isDistributor && (
                            <button
                              type="button"
                              onClick={() => handleOpenRevisionModalWithDO(d)}
                              className="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                              title="Revisi data Surat Jalan ini"
                            >
                              <Edit className="w-3.5 h-3.5 text-lime-600" />
                              <span>Revisi</span>
                            </button>
                          )}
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

      {/* Tab 3: Pesanan Mingguan Dapur MBG */}
      {activeTab === 'kitchen-orders' && (
        <div className="space-y-4">
          {kitchenOrders.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-400 space-y-3">
              <p>Belum ada pesanan mingguan dari Dapur MBG.</p>
              <button
                type="button"
                onClick={() => setIsKitchenOrderModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs cursor-pointer"
              >
                + Catat Pesanan Dapur MBG
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {kitchenOrders.map((ko) => {
                const margin = ko.total_selling_amount - ko.total_estimated_cost;
                const linkedSale = ko.linked_invoice_number
                  ? sales.find((s) => s.receipt_number === ko.linked_invoice_number)
                  : undefined;
                const linkedDO = ko.linked_do_number
                  ? deliveryOrders.find((d) => d.do_number === ko.linked_do_number)
                  : undefined;
                const isLinkedPaid =
                  linkedSale &&
                  (linkedSale.payment_status === 'PAID' ||
                    (linkedSale.paid_amount >= linkedSale.grand_total && linkedSale.payment_method !== 'CREDIT'));

                return (
                  <div key={ko.id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div>
                        <div className="font-mono font-bold text-slate-900">{ko.order_number} &bull; {ko.week_label}</div>
                        <div className="font-bold text-sm text-slate-900 mt-0.5">{ko.kitchen_name}</div>
                        <div className="text-[11px] text-slate-500">{ko.kitchen_address}</div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-lime-100 text-lime-900 border border-lime-300">
                          {ko.status}
                        </span>
                        {linkedSale && (
                          <button
                            type="button"
                            onClick={() => handleToggleMarkPaid(linkedSale)}
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border cursor-pointer transition-colors ${
                              isLinkedPaid
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                            }`}
                            title="Klik untuk ubah status Lunas / Belum Lunas"
                          >
                            {isLinkedPaid ? 'LUNAS (Ubah)' : 'BELUM LUNAS (Ubah)'}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 text-[11px]">
                      {ko.items.map((it, idx) => (
                        <div key={idx} className="flex justify-between text-slate-700">
                          <span>{it.product_name} ({it.quantity} {it.unit})</span>
                          <span className="font-mono font-semibold">Rp {(it.selling_price * it.quantity).toLocaleString('id-ID')}</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px] font-mono">
                      <div className="flex justify-between text-slate-600">
                        <span>Estimasi Belanja Supplier:</span>
                        <span className="font-bold text-slate-900">Rp {ko.total_estimated_cost.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Total Tagihan Mark-Up:</span>
                        <span className="font-bold text-slate-900">Rp {ko.total_selling_amount.toLocaleString('id-ID')}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-bold border-t border-slate-200 pt-1">
                        <span>Estimasi Margin SCS:</span>
                        <span>Rp {margin.toLocaleString('id-ID')}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (linkedDO) {
                            handleOpenPrintDO(linkedDO);
                            return;
                          }
                          const newDO = mockDatabaseService.createDeliveryOrder({
                            customerName: ko.kitchen_name,
                            customerPhone: ko.kitchen_phone,
                            shippingAddress: ko.kitchen_address,
                            driverName: 'Sodik (Distribusi)',
                            vehicleNumber: 'R-8921-DA',
                            deliveryDate: ko.delivery_target_date,
                            isStandalone: true,
                            notes: `Pesanan ${ko.order_number} (${ko.week_label})`,
                            items: ko.items.map((it) => ({
                              product_id: it.product_id,
                              product_name: it.product_name,
                              quantity: it.quantity,
                              unit: it.unit,
                            })),
                          });
                          mockDatabaseService.updateKitchenOrder(ko.id, {
                            status: 'SHIPPED',
                            linked_do_number: newDO.do_number,
                          });
                          setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                          setKitchenOrders(mockDatabaseService.getKitchenOrders());
                          handleOpenPrintDO(newDO);
                        }}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer flex items-center justify-center gap-1"
                      >
                        <Truck className="w-3.5 h-3.5" />
                        <span>{ko.linked_do_number ? `SJ: ${ko.linked_do_number}` : 'Buat Surat Jalan'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (linkedSale) {
                            handleOpenPrintInvoice(linkedSale);
                            return;
                          }
                          setB2BLinkedKitchenOrderId(ko.id);
                          setB2BCustomerName(ko.kitchen_name);
                          setB2BCustomerPhone(ko.kitchen_phone || '-');
                          setB2BCustomerAddress(ko.kitchen_address);
                          setB2BNotes(`Tagihan ${ko.order_number} (${ko.week_label})`);
                          setB2BItems(
                            ko.items.map((it) => ({
                              productId: it.product_id,
                              quantity: it.quantity,
                              unitPrice: it.selling_price,
                            }))
                          );
                          setIsB2BInvoiceModalOpen(true);
                        }}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer flex items-center justify-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5 text-lime-400" />
                        <span>{ko.linked_invoice_number ? `INV: ${ko.linked_invoice_number}` : 'Terbitkan Invoice'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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

      {/* Modal Barang Sampai + Foto Bukti Serah Terima (Pak Sodik) */}
      {activeDOForArrival && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-lime-600" />
                  Bukti Barang Sampai — {activeDOForArrival.do_number}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tujuan: {activeDOForArrival.customer_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveDOForArrival(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {activeDOForArrival.status === 'DELIVERED' && activeDOForArrival.delivery_photo_url ? (
              <div className="space-y-3 text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                  Barang sudah diterima pada{' '}
                  {activeDOForArrival.delivered_at
                    ? new Date(activeDOForArrival.delivered_at).toLocaleString('id-ID')
                    : '-'}{' '}
                  ({activeDOForArrival.delivered_by || activeDOForArrival.driver_name || 'Distributor'})
                </div>
                <img
                  src={activeDOForArrival.delivery_photo_url}
                  alt="Foto Barang Sampai"
                  className="w-full rounded-2xl border border-slate-200 max-h-72 object-cover"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveDOForArrival(null)}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <RealtimeCameraCapture
                  label="Ambil Foto Barang Sampai di Dapur MBG"
                  userName={currentUser.name}
                  facingMode="environment"
                  value={arrivalPhotoUrl}
                  onCapture={(url) => setArrivalPhotoUrl(url)}
                />

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveDOForArrival(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={!arrivalPhotoUrl}
                    onClick={() => {
                      mockDatabaseService.markDeliveryOrderDelivered(
                        activeDOForArrival.do_number,
                        arrivalPhotoUrl,
                        currentUser.name
                      );
                      setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                      setActiveDOForArrival(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 disabled:opacity-40 text-lime-950 font-bold cursor-pointer disabled:cursor-not-allowed"
                  >
                    Konfirmasi Barang Sampai
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Form Keluhan / Selisih Pengiriman Lapangan (Pak Sodik) */}
      {activeDOForComplaint && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  Form Keluhan / Selisih Pengiriman — {activeDOForComplaint.do_number}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Catat kendala barang dari {activeDOForComplaint.customer_name} agar ditindaklanjuti Gudang &amp; Akuntan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveDOForComplaint(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!complaintItemName.trim() || !complaintDescription.trim()) return;
                const updated = mockDatabaseService.addDeliveryComplaint(activeDOForComplaint.do_number, {
                  issue_type: complaintIssueType,
                  item_name: complaintItemName.trim(),
                  qty_affected: Number(complaintQtyAffected) || 1,
                  description: complaintDescription.trim(),
                  photo_url: complaintPhotoUrl || undefined,
                  reported_by: currentUser.name,
                });
                setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                if (updated) setActiveDOForComplaint(updated);
                setComplaintDescription('');
                setComplaintPhotoUrl('');
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Jenis Keluhan:</label>
                  <select
                    value={complaintIssueType}
                    onChange={(e) => setComplaintIssueType(e.target.value as DeliveryComplaint['issue_type'])}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold"
                  >
                    <option value="KURANG">Barang Kurang</option>
                    <option value="RUSAK">Barang Rusak / Cacat</option>
                    <option value="SALAH_KIRIM">Salah Kirim Barang</option>
                    <option value="MINTA_GANTI">Minta Ganti / Retur</option>
                    <option value="LAINNYA">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Jumlah Terdampak:</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={complaintQtyAffected}
                    onChange={(e) => setComplaintQtyAffected(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Barang Bermasalah:</label>
                {activeDOForComplaint.items.length > 0 ? (
                  <select
                    value={complaintItemName}
                    onChange={(e) => setComplaintItemName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium"
                  >
                    {activeDOForComplaint.items.map((it, idx) => (
                      <option key={idx} value={it.product_name}>
                        {it.product_name} ({it.quantity} {it.unit})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    value={complaintItemName}
                    onChange={(e) => setComplaintItemName(e.target.value)}
                    placeholder="Nama barang..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  />
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Detail Keluhan Dapur:</label>
                <textarea
                  rows={2}
                  required
                  value={complaintDescription}
                  onChange={(e) => setComplaintDescription(e.target.value)}
                  placeholder="Contoh: Telur pecah 2 kg saat diterima pihak dapur, minta diganti..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                />
              </div>

              <RealtimeCameraCapture
                label="Foto Bukti Keluhan (Opsional)"
                userName={currentUser.name}
                facingMode="environment"
                value={complaintPhotoUrl}
                onCapture={(url) => setComplaintPhotoUrl(url)}
              />

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveDOForComplaint(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  Simpan Keluhan Pengiriman
                </button>
              </div>
            </form>

            {/* Daftar Keluhan Tercatat */}
            {(activeDOForComplaint.complaints?.length || 0) > 0 && (
              <div className="pt-3 border-t border-slate-200 space-y-2">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Riwayat Keluhan pada {activeDOForComplaint.do_number}
                </h4>
                {activeDOForComplaint.complaints!.map((c) => (
                  <div key={c.id} className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-xs space-y-1">
                    <div className="flex items-center justify-between font-bold text-rose-800">
                      <span>{c.issue_type} &bull; {c.item_name} ({c.qty_affected})</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-white border border-rose-200">{c.status}</span>
                    </div>
                    <p className="text-slate-700">{c.description}</p>
                    <p className="text-[10px] text-slate-500">
                      Pelapor: {c.reported_by} &bull; {new Date(c.reported_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Buat Invoice Penjualan B2B (Mark-Up Dapur MBG) */}
      {isB2BInvoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-lime-600" />
                  Buat Invoice Penjualan Dapur MBG (Mark-Up B2B)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Atur harga jual mark-up per barang untuk tagihan resmi Dapur MBG.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsB2BInvoiceModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const saleItems = b2bItems
                  .map((it) => {
                    const product = products.find((p) => p.id === it.productId);
                    if (!product) return null;
                    return { product, quantity: Number(it.quantity) || 1, customUnitPrice: Number(it.unitPrice) || product.selling_price };
                  })
                  .filter(Boolean) as { product: typeof products[0]; quantity: number; customUnitPrice: number }[];
                if (saleItems.length === 0) return;

                const total = saleItems.reduce((s, it) => s + it.customUnitPrice * it.quantity, 0);
                const newSale = mockDatabaseService.createSale({
                  items: saleItems,
                  paymentMethod: b2bPaymentMethod,
                  paidAmount: b2bPaymentMethod === 'CREDIT' ? 0 : total,
                  user: currentUser,
                  customerName: b2bCustomerName,
                  customerPhone: b2bCustomerPhone,
                  customerAddress: b2bCustomerAddress,
                  dueDate: b2bPaymentMethod === 'CREDIT' ? b2bDueDate : undefined,
                  notes: b2bNotes || undefined,
                });

                if (b2bLinkedKitchenOrderId) {
                  mockDatabaseService.updateKitchenOrder(b2bLinkedKitchenOrderId, {
                    status: 'INVOICED',
                    linked_invoice_number: newSale.receipt_number,
                  });
                  setKitchenOrders(mockDatabaseService.getKitchenOrders());
                }

                setSales(mockDatabaseService.getSales());
                setIsB2BInvoiceModalOpen(false);
                handleOpenPrintInvoice(newSale);
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nama Dapur MBG / Penerima:</label>
                  <input
                    type="text"
                    required
                    value={b2bCustomerName}
                    onChange={(e) => setB2BCustomerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">No. HP / Kontak Dapur:</label>
                  <input
                    type="text"
                    value={b2bCustomerPhone}
                    onChange={(e) => setB2BCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Alamat Dapur MBG:</label>
                <input
                  type="text"
                  required
                  value={b2bCustomerAddress}
                  onChange={(e) => setB2BCustomerAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Metode Pembayaran:</label>
                  <select
                    value={b2bPaymentMethod}
                    onChange={(e) => setB2BPaymentMethod(e.target.value as 'CASH' | 'QRIS' | 'CREDIT')}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-semibold"
                  >
                    <option value="CREDIT">Tempo (Kredit / Piutang Dapur)</option>
                    <option value="QRIS">Transfer Bank / QRIS (Lunas)</option>
                    <option value="CASH">Tunai (Lunas)</option>
                  </select>
                </div>
                {b2bPaymentMethod === 'CREDIT' && (
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Jatuh Tempo:</label>
                    <input
                      type="date"
                      value={b2bDueDate}
                      onChange={(e) => setB2BDueDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                    />
                  </div>
                )}
              </div>

              {/* Items with Mark-Up Price */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="block text-slate-700 font-semibold">Rincian Barang &amp; Harga Mark-Up (Rp):</label>
                {b2bItems.map((it, idx) => {
                  const prod = products.find((p) => p.id === it.productId);
                  return (
                    <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-12 gap-2 items-center">
                      <div className="col-span-5">
                        <select
                          value={it.productId}
                          onChange={(e) => {
                            const p = products.find((x) => x.id === e.target.value);
                            const next = [...b2bItems];
                            next[idx].productId = e.target.value;
                            if (p) next[idx].unitPrice = p.selling_price;
                            setB2BItems(next);
                          }}
                          className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium"
                        >
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (Modal Rp {p.cost_price.toLocaleString('id-ID')})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-2">
                        <input
                          type="number"
                          min="1"
                          value={it.quantity}
                          onChange={(e) => {
                            const next = [...b2bItems];
                            next[idx].quantity = Number(e.target.value) || 1;
                            setB2BItems(next);
                          }}
                          className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-center font-bold"
                        />
                      </div>
                      <div className="col-span-4">
                        <RupiahInput
                          value={it.unitPrice}
                          onChange={(val) => {
                            const next = [...b2bItems];
                            next[idx].unitPrice = val;
                            setB2BItems(next);
                          }}
                          className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-right font-mono font-bold"
                        />
                      </div>
                      <div className="col-span-1 text-right text-[10px] text-slate-400">
                        {prod?.unit || 'pcs'}
                      </div>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    const p = products[0];
                    setB2BItems([...b2bItems, { productId: p?.id || '', quantity: 1, unitPrice: p?.selling_price || 0 }]);
                  }}
                  className="text-[11px] font-semibold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Baris Barang</span>
                </button>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">Catatan Faktur (Opsional):</label>
                <input
                  type="text"
                  value={b2bNotes}
                  onChange={(e) => setB2BNotes(e.target.value)}
                  placeholder="Contoh: Ref Surat Jalan SJ-SCS-..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsB2BInvoiceModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                >
                  Terbitkan &amp; Cetak Invoice A4
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Catat Pesanan Mingguan Dapur MBG */}
      {isKitchenOrderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Catat Pesanan Mingguan Dapur MBG
                </h3>
                <p className="text-[11px] text-slate-500">
                  Daftar kebutuhan mingguan dapur sebagai acuan belanja supplier, Surat Jalan, &amp; Invoice.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsKitchenOrderModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const items = koItems
                  .map((it) => {
                    const p = products.find((x) => x.id === it.productId);
                    if (!p) return null;
                    return {
                      product_id: p.id,
                      product_name: p.name,
                      quantity: Number(it.quantity) || 1,
                      unit: p.unit,
                      estimated_cost: p.cost_price,
                      selling_price: Number(it.sellingPrice) || p.selling_price,
                    };
                  })
                  .filter(Boolean) as KitchenOrder['items'];
                if (items.length === 0) return;

                mockDatabaseService.createKitchenOrder({
                  kitchenName: koKitchenName,
                  kitchenPhone: koKitchenPhone,
                  kitchenAddress: koKitchenAddress,
                  weekLabel: koWeekLabel,
                  deliveryTargetDate: koTargetDate,
                  items,
                  notes: koNotes || undefined,
                  createdBy: currentUser.name,
                });
                setKitchenOrders(mockDatabaseService.getKitchenOrders());
                setIsKitchenOrderModalOpen(false);
                setActiveTab('kitchen-orders');
              }}
              className="space-y-3 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Nama Dapur MBG:</label>
                  <input
                    type="text"
                    required
                    value={koKitchenName}
                    onChange={(e) => setKoKitchenName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Periode / Minggu:</label>
                  <input
                    type="text"
                    required
                    value={koWeekLabel}
                    onChange={(e) => setKoWeekLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Alamat Dapur:</label>
                  <input
                    type="text"
                    required
                    value={koKitchenAddress}
                    onChange={(e) => setKoKitchenAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Target Tanggal Kirim:</label>
                  <input
                    type="date"
                    required
                    value={koTargetDate}
                    onChange={(e) => setKoTargetDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <label className="block text-slate-700 font-semibold">Daftar Kebutuhan Barang &amp; Harga Mark-Up:</label>
                {koItems.map((it, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-6">
                      <select
                        value={it.productId}
                        onChange={(e) => {
                          const p = products.find((x) => x.id === e.target.value);
                          const next = [...koItems];
                          next[idx].productId = e.target.value;
                          if (p) next[idx].sellingPrice = p.selling_price;
                          setKoItems(next);
                        }}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.unit})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2">
                      <input
                        type="number"
                        min="1"
                        value={it.quantity}
                        onChange={(e) => {
                          const next = [...koItems];
                          next[idx].quantity = Number(e.target.value) || 1;
                          setKoItems(next);
                        }}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-center font-bold"
                      />
                    </div>
                    <div className="col-span-4">
                      <RupiahInput
                        value={it.sellingPrice}
                        onChange={(val) => {
                          const next = [...koItems];
                          next[idx].sellingPrice = val;
                          setKoItems(next);
                        }}
                        className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-right font-mono font-bold"
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const p = products[0];
                    setKoItems([...koItems, { productId: p?.id || '', quantity: 1, sellingPrice: p?.selling_price || 0 }]);
                  }}
                  className="text-[11px] font-semibold text-teal-700 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Kebutuhan Barang</span>
                </button>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsKitchenOrderModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                >
                  Simpan Pesanan Dapur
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
