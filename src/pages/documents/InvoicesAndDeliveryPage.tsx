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
  Check,
  AlertTriangle,
  RotateCcw,
  Camera,
  Trash2,
  X,
} from 'lucide-react';
import { User, Sale, DeliveryOrder, DeliveryComplaint, KitchenOrder } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { DocumentPrintModal } from '../../components/documents/DocumentPrintModal';
import { RealtimeCameraCapture } from '../../components/camera/RealtimeCameraCapture';
import { RupiahInput } from '../../components/common/RupiahInput';
import { PopupAlertModal, PopupAlertState } from '../../components/common/PopupAlertModal';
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
  const canAccessInvoices = currentUser.role === 'accountant' || currentUser.role === 'owner';
  const canAccessDeliveries = currentUser.role === 'admin' || currentUser.role === 'cashier' || currentUser.role === 'owner';
  const canAccessKitchenOrders = !isDistributor;
  const [activeTab, setActiveTab] = useState<'invoices' | 'deliveries' | 'kitchen-orders' | 'returns'>(
    !canAccessInvoices
      ? initialTab === 'kitchen-orders' && canAccessKitchenOrders
        ? 'kitchen-orders'
        : 'deliveries'
      : !canAccessDeliveries
        ? initialTab === 'kitchen-orders'
          ? 'kitchen-orders'
          : 'invoices'
        : initialTab
  );

  React.useEffect(() => {
    if (!canAccessInvoices) {
      setActiveTab(initialTab === 'kitchen-orders' && canAccessKitchenOrders ? 'kitchen-orders' : 'deliveries');
    } else if (!canAccessDeliveries) {
      setActiveTab(initialTab === 'kitchen-orders' ? 'kitchen-orders' : 'invoices');
    } else if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab, canAccessInvoices, canAccessDeliveries, canAccessKitchenOrders]);

  const [adminFollowupId, setAdminFollowupId] = useState<string | null>(null);
  const [adminFollowupNote, setAdminFollowupNote] = useState('');
  const [previewReturnPhoto, setPreviewReturnPhoto] = useState<string | null>(null);

  React.useEffect(() => {
    let mounted = true;
    mockDatabaseService
      .syncWithDatabase()
      .then((ok) => {
        if (!ok || !mounted) return;
        setSales(mockDatabaseService.getSales());
        setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
        setKitchenOrders(mockDatabaseService.getKitchenOrders());
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [activeTab]);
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

  React.useEffect(() => {
    mockDatabaseService.syncWithDatabase().then((ok) => {
      if (ok) {
        setSales(mockDatabaseService.getSales());
        setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
        setKitchenOrders(mockDatabaseService.getKitchenOrders());
      }
    });
  }, [activeTab]);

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
  const [revisionReturnNotes, setRevisionReturnNotes] = useState('');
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
  const [editingKitchenOrderId, setEditingKitchenOrderId] = useState<string | null>(null);
  const [koKitchenName, setKoKitchenName] = useState('Dapur MBG Banjarnegara 01');
  const [koKitchenPhone, setKoKitchenPhone] = useState('0812-3456-7890');
  const [koKitchenAddress, setKoKitchenAddress] = useState('Jl. Raya Banjarnegara');
  const [koWeekLabel, setKoWeekLabel] = useState('Minggu 1 - Des 2026');
  const [koTargetDate, setKoTargetDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [koNotes, setKoNotes] = useState('');
  const [koItems, setKoItems] = useState<
    Array<{ productId: string; quantity: number; sellingPrice: number; deliveryDate: string }>
  >(() => [
    {
      productId: products[0]?.id || '',
      quantity: 10,
      sellingPrice: products[0]?.selling_price || 0,
      deliveryDate: new Date().toISOString().split('T')[0],
    },
  ]);

  // Reject Kitchen Order / Invoice Modal state (Akuntan -> Admin)
  const [rejectingKitchenOrder, setRejectingKitchenOrder] = useState<KitchenOrder | null>(null);
  const [rejectReasonText, setRejectReasonText] = useState('');
  const [popupAlert, setPopupAlert] = useState<PopupAlertState | null>(null);

  const isSalePaid = (s: Sale) =>
    s.payment_status === 'PAID' ||
    (s.payment_status !== 'UNPAID' && s.paid_amount >= s.grand_total && s.payment_method !== 'CREDIT');

  const filteredSales = sales.filter((s) => {
    const matchesQuery =
      s.receipt_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.customer_name && s.customer_name.toLowerCase().includes(searchQuery.toLowerCase()));

    const isPaid = isSalePaid(s);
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
    setActiveSaleForPrint(sale);
    setSelectedPrintType('INVOICE');
  };

  const handleApproveKitchenOrder = (ko: KitchenOrder, sale?: Sale) => {
    mockDatabaseService.updateKitchenOrder(ko.id, {
      status: 'INVOICED',
      rejection_reason: '',
    });
    setKitchenOrders(mockDatabaseService.getKitchenOrders());
    setPopupAlert({
      type: 'success',
      title: 'Invoice Disetujui (Approved)',
      message: `Pesanan ${ko.order_number}${sale ? ` (${sale.receipt_number})` : ''} telah di-Approve Akuntan dengan status BELUM LUNAS. Klik "Tandai Lunas" setelah pembayaran diterima.`,
    });
  };

  const handleOpenPrintDO = (doItem: DeliveryOrder) => {
    setActiveDOForPrint(doItem);
    setSelectedPrintType('DELIVERY_ORDER');
  };

  const handleToggleMarkPaid = (sale: Sale) => {
    const currentIsPaid = isSalePaid(sale);
    const nextStatus = currentIsPaid ? 'UNPAID' : 'PAID';
    if (nextStatus === 'PAID') {
      mockDatabaseService.settleCustomerReceivable(sale.id, 'BANK', currentUser);
    } else {
      mockDatabaseService.updateSalePaymentStatus(sale.id, 'UNPAID');
    }
    setSales(mockDatabaseService.getSales());

    if (nextStatus === 'PAID') {
      const linkedKo = kitchenOrders.find((ko) => ko.linked_invoice_number === sale.receipt_number);
      if (linkedKo && !linkedKo.linked_do_number) {
        const groupedByDate = new Map<string, KitchenOrder['items']>();
        for (const it of linkedKo.items) {
          const dKey = it.delivery_date || linkedKo.delivery_target_date || new Date().toISOString().split('T')[0];
          const arr = groupedByDate.get(dKey) || [];
          arr.push(it);
          groupedByDate.set(dKey, arr);
        }
        const sortedDates = Array.from(groupedByDate.keys()).sort();
        const createdDOs: DeliveryOrder[] = [];
        sortedDates.forEach((dKey, idx) => {
          const dateItems = groupedByDate.get(dKey) || [];
          const autoDO = mockDatabaseService.createDeliveryOrder({
            saleId: sale.id,
            saleReceiptNumber: sale.receipt_number,
            customerName: linkedKo.kitchen_name,
            customerPhone: linkedKo.kitchen_phone,
            shippingAddress: linkedKo.kitchen_address,
            driverName: 'Sodik (Distribusi)',
            vehicleNumber: 'R-8921-DA',
            deliveryDate: dKey,
            notes: `Otomatis terbit setelah Invoice ${sale.receipt_number} disetujui Akuntan (${linkedKo.order_number} • Pengiriman ${idx + 1}/${sortedDates.length}: ${dKey})`,
            items: dateItems.map((it) => ({
              product_id: it.product_id,
              product_name: it.product_name,
              quantity: it.quantity,
              unit: it.unit,
              delivery_date: it.delivery_date || dKey,
            })),
          });
          createdDOs.push(autoDO);
        });
        mockDatabaseService.updateKitchenOrder(linkedKo.id, {
          linked_do_number: createdDOs.map((d) => d.do_number).join(', '),
        });
        setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
        setKitchenOrders(mockDatabaseService.getKitchenOrders());
        setPopupAlert({
          type: 'success',
          title: 'Invoice Lunas & Surat Jalan Terbit!',
          message:
            createdDOs.length > 1
              ? `Invoice ${sale.receipt_number} LUNAS dan ${createdDOs.length} Surat Jalan (per tanggal kirim) otomatis diterbitkan: ${createdDOs.map((d) => d.do_number).join(', ')}.`
              : `Invoice ${sale.receipt_number} ditandai LUNAS dan Surat Jalan ${createdDOs[0]?.do_number} otomatis diterbitkan di Admin.`,
        });
      }
    }
  };

  // 1. Create DO from existing Sale (memecah per tanggal pengiriman jika berasal dari Pesanan Dapur multi-tanggal)
  const handleCreateNewDO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSaleForDO) return;

    const linkedKo = kitchenOrders.find(
      (ko) => ko.linked_invoice_number === targetSaleForDO.receipt_number
    );

    if (linkedKo && linkedKo.items.some((it) => it.delivery_date)) {
      const groupedByDate = new Map<string, KitchenOrder['items']>();
      for (const it of linkedKo.items) {
        const dKey = it.delivery_date || linkedKo.delivery_target_date || new Date().toISOString().split('T')[0];
        const arr = groupedByDate.get(dKey) || [];
        arr.push(it);
        groupedByDate.set(dKey, arr);
      }
      const sortedDates = Array.from(groupedByDate.keys()).sort();
      const createdDOs: DeliveryOrder[] = [];
      sortedDates.forEach((dKey, idx) => {
        const dateItems = groupedByDate.get(dKey) || [];
        const newDO = mockDatabaseService.createDeliveryOrder({
          saleId: targetSaleForDO.id,
          saleReceiptNumber: targetSaleForDO.receipt_number,
          customerName: targetSaleForDO.customer_name || 'Pelanggan Toko',
          customerPhone: targetSaleForDO.customer_phone,
          shippingAddress: shippingAddress,
          driverName: driverName,
          vehicleNumber: vehicleNumber,
          deliveryDate: dKey,
          notes: `Pengiriman ${idx + 1}/${sortedDates.length} (${dKey}) • ${linkedKo.order_number}`,
          items: dateItems.map((it) => ({
            product_id: it.product_id,
            product_name: it.product_name,
            quantity: it.quantity,
            unit: it.unit,
            delivery_date: it.delivery_date || dKey,
          })),
        });
        createdDOs.push(newDO);
      });
      mockDatabaseService.updateKitchenOrder(linkedKo.id, {
        linked_do_number: createdDOs.map((d) => d.do_number).join(', '),
      });
      setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
      setKitchenOrders(mockDatabaseService.getKitchenOrders());
      setIsCreateDOModalOpen(false);
      setPopupAlert({
        type: 'success',
        title: `${createdDOs.length} Surat Jalan Berhasil Dibuat!`,
        message: `Surat Jalan dibuat per tanggal pengiriman: ${createdDOs.map((d) => `${d.do_number} (${d.delivery_date})`).join(', ')}.`,
      });
      return;
    }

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
    setPopupAlert({
      type: 'success',
      title: 'Surat Jalan Berhasil Dibuat!',
      message: `Surat Jalan ${newDO.do_number} berhasil dibuat. Klik tombol Cetak SJ jika ingin melihat atau mencetak dokumen.`,
    });
  };

  // 2. Create Standalone Early DO (Dibuat Lebih Awal Tanpa Menunggu Stok/Nota)
  const handleCreateStandaloneDO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!standaloneCustomerName.trim()) {
      setPopupAlert({
        type: 'error',
        title: 'Form Belum Lengkap',
        message: 'Nama pelanggan / penerima wajib diisi.',
      });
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
    setPopupAlert({
      type: 'success',
      title: 'Surat Jalan Berhasil Dibuat!',
      message: `Surat Jalan ${newDO.do_number} berhasil disimpan. Klik tombol Cetak SJ jika ingin melihat atau mencetak dokumen.`,
    });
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
      setRevisionReturnNotes(found.return_notes || '');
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
    setRevisionReturnNotes(d.return_notes || '');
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
      returnNotes: revisionReturnNotes,
      items: revisionItems,
    });

    if (updated) {
      const trimmedReturn = revisionReturnNotes.trim();
      if (trimmedReturn && trimmedReturn !== (selectedDOForRevision.return_notes || '').trim()) {
        mockDatabaseService.addDeliveryComplaint(updated.do_number, {
          issue_type: 'MINTA_GANTI',
          item_name:
            updated.items.map((it) => `${it.product_name} (${it.quantity} ${it.unit})`).join(', ') ||
            'Barang Pengiriman',
          qty_affected: 1,
          description: `[Revisi/Returan Admin] ${trimmedReturn}`,
          reported_by: currentUser.name,
        });
      }
      setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
      setIsRevisionModalOpen(false);
      setSelectedDOForRevision(null);
      setPopupAlert({
        type: 'success',
        title: 'Revisi Surat Jalan Berhasil!',
        message: trimmedReturn
          ? `Surat Jalan ${updated.do_number} berhasil direvisi (Revisi ke-${updated.revision_count || 1}) dan catatan returan otomatis masuk ke modul Akuntan.`
          : `Surat Jalan ${updated.do_number} berhasil direvisi (Revisi ke-${updated.revision_count || 1}). Data otomatis diperbarui.`,
      });
    } else {
      setPopupAlert({
        type: 'error',
        title: 'Gagal Menyimpan Revisi',
        message: 'Surat Jalan tidak ditemukan atau gagal diperbarui.',
      });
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
    mockDatabaseService.updateSaleLock(tempoSale.id, true);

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
              ? 'Pengiriman Barang'
              : !canAccessInvoices
                ? 'Surat Jalan Pengiriman (DO) & Catatan Returan'
                : !canAccessDeliveries
                  ? 'Faktur Penjualan (Invoice) & Tagihan Dapur'
                  : 'Dokumen Faktur & Surat Jalan (PDF Resmi A4)'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {isDistributor
              ? 'Konfirmasi barang sampai di lokasi tujuan & laporkan returan lapangan.'
              : !canAccessInvoices
                ? 'Kelola & cetak Surat Jalan fisik beserta catatan returan barang langsung di SJ (tanpa foto pengantaran).'
                : !canAccessDeliveries
                  ? 'Kelola Faktur Penjualan (Lunas/Tempo) dan tagihan Dapur MBG resmi berformat PDF A4.'
                  : 'Unduh & cetak Faktur Penjualan (Lunas/Tempo) serta Surat Jalan Ekspedisi fisik.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Tombol Buat Invoice Dapur (Khusus Akuntan & Owner) */}
          {canAccessInvoices && (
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
          )}

          {/* Tombol Catat Pesanan Dapur MBG (Admin, Akuntan (Darurat), & Owner) */}
          {canAccessKitchenOrders && (
            <button
              type="button"
              onClick={() => {
                setEditingKitchenOrderId(null);
                setKoKitchenName('Dapur MBG Banjarnegara 01');
                setKoKitchenPhone('0812-3456-7890');
                setKoKitchenAddress('Jl. Raya Banjarnegara');
                setKoWeekLabel('Minggu 1 - Des 2026');
                const todayIso = new Date().toISOString().split('T')[0];
                setKoTargetDate(todayIso);
                setKoNotes('');
                setKoItems([
                  {
                    productId: products[0]?.id || '',
                    quantity: 10,
                    sellingPrice: products[0]?.selling_price || 0,
                    deliveryDate: todayIso,
                  },
                ]);
                setIsKitchenOrderModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-lime-600" />
              <span>Pesanan Dapur MBG</span>
            </button>
          )}

          {/* Tombol Buat & Revisi Surat Jalan (Admin & Owner) */}
          {canAccessDeliveries && !isDistributor && (
            <>
              <button
                type="button"
                onClick={() => setIsStandaloneDOModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Truck className="w-4 h-4" />
                <span>Buat Surat Jalan</span>
              </button>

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
                <span>Revisi / Returan SJ</span>
              </button>
            </>
          )}

          {/* Tab Switcher (disembunyikan untuk Distributor karena hanya 1 halaman Pengiriman) */}
          {!isDistributor && (
            <div className="flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs">
            {canAccessInvoices && (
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
            )}
            {canAccessDeliveries && (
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
            )}
            {canAccessKitchenOrders && (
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
            )}
            {!isDistributor && (
              <button
                type="button"
                onClick={() => setActiveTab('returns')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'returns'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  Returan Pengiriman ({deliveryOrders.reduce((acc, d) => acc + (d.complaints?.length || 0), 0)})
                </span>
              </button>
            )}
          </div>
          )}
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
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="p-3">No. Faktur</th>
                  <th className="p-3">Tanggal &amp; Kasir</th>
                  <th className="p-3">Pelanggan / Toko</th>
                  <th className="p-3 text-right">Total Nilai</th>
                  <th className="p-3 text-center">Status Pembayaran</th>
                  <th className="p-3 text-center">Aksi Dokumen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Tidak ada transaksi faktur yang cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredSales.map((s) => {
                    const isPaid = isSalePaid(s);
                    const linkedOrder = kitchenOrders.find((ko) => ko.linked_invoice_number === s.receipt_number);

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-mono font-bold text-slate-900">
                          <div>{s.receipt_number}</div>
                          {linkedOrder && (
                            <div className="text-[10px] font-normal text-slate-500">
                              {linkedOrder.order_number}
                              {linkedOrder.status === 'REJECTED' && (
                                <span className="ml-1 text-rose-600 font-bold">(Dikembalikan ke Admin)</span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="text-slate-800 font-medium">
                            {new Date(s.created_at).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </div>
                          <div className="text-[10px] text-slate-400">{s.cashier_name || 'Admin'}</div>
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
                            {linkedOrder?.status === 'REJECTED' ? (
                              <>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-300">
                                  DITOLAK (MENUNGGU ADMIN)
                                </span>
                                {linkedOrder.rejection_reason && (
                                  <span className="text-[10px] text-rose-600 max-w-[160px] truncate" title={linkedOrder.rejection_reason}>
                                    {linkedOrder.rejection_reason}
                                  </span>
                                )}
                              </>
                            ) : linkedOrder?.status === 'REQUESTED' ? (
                              <>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                                  MENUNGGU APPROVE
                                </span>
                                <span className="text-[9px] font-semibold text-slate-500">BELUM LUNAS</span>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => handleApproveKitchenOrder(linkedOrder, s)}
                                    className="px-2.5 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectingKitchenOrder(linkedOrder);
                                      setRejectReasonText('');
                                    }}
                                    className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Tolak
                                  </button>
                                </div>
                              </>
                            ) : isPaid ? (
                              <>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  LUNAS
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleToggleMarkPaid(s)}
                                  className="text-[9px] text-slate-400 hover:text-slate-700 underline cursor-pointer"
                                >
                                  Batalkan Lunas
                                </button>
                              </>
                            ) : (
                              <>
                                <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                                  BELUM LUNAS
                                </span>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleMarkPaid(s)}
                                    className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Tandai Lunas
                                  </button>
                                  {linkedOrder && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRejectingKitchenOrder(linkedOrder);
                                        setRejectReasonText('');
                                      }}
                                      className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                                    >
                                      Tolak
                                    </button>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </td>

                        <td className="p-3 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            {/* Cetak Invoice Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenPrintInvoice(s)}
                              className="px-2.5 py-1 rounded-lg font-medium text-xs flex items-center gap-1 transition-all bg-slate-900 hover:bg-slate-800 text-white shadow-2xs cursor-pointer"
                              title="Cetak Faktur Penjualan Resmi A4"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak Faktur</span>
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
        <>
          {/* Mobile / Android Card List (efisien untuk layar kecil & kurir lapangan) */}
          <div className="md:hidden space-y-3">
            {filteredDOs.length === 0 ? (
              <div className="p-8 text-center rounded-2xl border border-slate-200 bg-white text-xs text-slate-400">
                Tidak ada Surat Jalan yang cocok dengan pencarian.
              </div>
            ) : (
              filteredDOs.map((d) => (
                <div
                  key={d.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-teal-700 text-sm">{d.do_number}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        d.status === 'DELIVERED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-teal-50 text-teal-700 border-teal-200'
                      }`}
                    >
                      {d.status === 'DELIVERED' ? 'SAMPAI (TERKIRIM)' : d.status}
                    </span>
                  </div>

                  <div>
                    <div className="font-bold text-slate-900 text-sm">{d.customer_name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{d.shipping_address}</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Tgl Kirim: <strong className="text-slate-600">{d.delivery_date}</strong> &bull; {d.items.length} item
                    </div>
                  </div>

                  {d.items.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 space-y-0.5">
                      {d.items.slice(0, 3).map((it, idx) => (
                        <div key={idx} className="flex justify-between gap-2">
                          <span className="truncate">{it.product_name}</span>
                          <span className="font-mono font-semibold text-slate-800 shrink-0">
                            {it.quantity} {it.unit}
                          </span>
                        </div>
                      ))}
                      {d.items.length > 3 && (
                        <div className="text-[10px] text-slate-400">+{d.items.length - 3} item lainnya</div>
                      )}
                    </div>
                  )}

                  {(d.return_notes || (d.complaints?.length || 0) > 0) && (
                    <div className="text-[11px] text-rose-700 font-semibold bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                      Returan: {d.return_notes || `${d.complaints!.length} catatan`}
                    </div>
                  )}

                  {isDistributor ? (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {d.status === 'DELIVERED' ? (
                        <div className="py-2 px-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center justify-center gap-1.5">
                          <Check className="w-4 h-4" />
                          <span>Sudah Sampai</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            mockDatabaseService.updateDeliveryOrderStatus(d.id, 'DELIVERED');
                            setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                          }}
                          className="py-2 px-3 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>Sampai</span>
                        </button>
                      )}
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
                        className="py-2 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span>Report Returan</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleOpenPrintDO(d)}
                        className="flex-1 py-2 px-3 rounded-xl bg-slate-900 text-white font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak SJ</span>
                      </button>
                      {d.status !== 'DELIVERED' && (
                        <button
                          type="button"
                          onClick={() => {
                            mockDatabaseService.updateDeliveryOrderStatus(d.id, 'DELIVERED');
                            setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                          }}
                          className="flex-1 py-2 px-3 rounded-xl bg-lime-400 text-lime-950 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Sampai</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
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
                          {d.status === 'DELIVERED' ? 'SAMPAI (TERKIRIM)' : d.status}
                        </span>
                        {d.revision_count ? (
                          <div className="text-[9px] text-amber-700 font-semibold mt-1">
                            Rev #{d.revision_count}
                          </div>
                        ) : null}
                        {(d.return_notes || (d.complaints?.length || 0) > 0) && (
                          <div className="text-[10px] text-rose-700 font-semibold mt-1">
                            Returan: {d.return_notes || `${d.complaints!.length} catatan`}
                          </div>
                        )}
                      </td>
                      <td className="p-3 text-center">
                        {isDistributor ? (
                          <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                            {d.status === 'DELIVERED' ? (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold text-xs inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>Sudah Sampai</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  mockDatabaseService.updateDeliveryOrderStatus(d.id, 'DELIVERED');
                                  setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                                }}
                                className="px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                                title="Tandai barang sudah sampai di tujuan"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Sampai</span>
                              </button>
                            )}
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
                              className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                              title="Laporkan barang kurang, rusak, atau returan di lapangan"
                            >
                              <AlertTriangle className="w-3.5 h-3.5" />
                              <span>Report Returan</span>
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenPrintDO(d)}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak SJ</span>
                            </button>

                            {d.status !== 'DELIVERED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  mockDatabaseService.updateDeliveryOrderStatus(d.id, 'DELIVERED');
                                  setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                                }}
                                className="px-2.5 py-1 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-semibold text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                                title="Tandai barang sudah sampai sesuai Surat Jalan"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Tandai Sampai</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenRevisionModalWithDO(d)}
                              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium text-xs inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                              title="Revisi data & tulis catatan returan di Surat Jalan ini"
                            >
                              <Edit className="w-3.5 h-3.5 text-lime-600" />
                              <span>Revisi / Returan</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
        </>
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
                const isLinkedPaid = linkedSale ? isSalePaid(linkedSale) : false;

                return (
                  <div key={ko.id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div>
                        <div className="font-mono font-bold text-slate-900">{ko.order_number} &bull; {ko.week_label}</div>
                        <div className="font-bold text-sm text-slate-900 mt-0.5">{ko.kitchen_name}</div>
                        <div className="text-[11px] text-slate-500">{ko.kitchen_address}</div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            ko.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800 border-rose-300'
                              : ko.status === 'REQUESTED'
                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                              : 'bg-lime-100 text-lime-900 border-lime-300'
                          }`}
                        >
                          {ko.status === 'REJECTED'
                            ? 'DITOLAK AKUNTAN'
                            : ko.status === 'REQUESTED'
                            ? 'MENUNGGU APPROVE'
                            : ko.status === 'INVOICED'
                            ? 'APPROVED'
                            : ko.status}
                        </span>
                        {linkedSale && (
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                              isLinkedPaid
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {isLinkedPaid ? 'INVOICE LUNAS' : 'BELUM LUNAS'}
                          </span>
                        )}
                      </div>
                    </div>

                    {ko.status === 'REJECTED' && ko.rejection_reason && (
                      <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Catatan Penolakan Akuntan:</span> {ko.rejection_reason}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1 text-[11px]">
                      {ko.items.map((it, idx) => {
                        const unitPrice = Number(it.selling_price ?? (it as any).selling_unit_price ?? 0) || 0;
                        return (
                          <div key={idx} className="flex justify-between text-slate-700">
                            <span>{it.product_name} ({it.quantity} {it.unit})</span>
                            <span className="font-mono font-semibold">Rp {(unitPrice * (Number(it.quantity) || 0)).toLocaleString('id-ID')}</span>
                          </div>
                        );
                      })}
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
                      {/* Surat Jalan: Hanya Admin & Owner (tampil setelah di-Approve Akuntan) */}
                      {canAccessDeliveries && !isDistributor && ko.status !== 'REJECTED' && ko.status !== 'REQUESTED' && (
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
                                delivery_date: it.delivery_date || ko.delivery_target_date,
                              })),
                            });
                            mockDatabaseService.updateKitchenOrder(ko.id, {
                              status: 'SHIPPED',
                              linked_do_number: newDO.do_number,
                            });
                            setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                            setKitchenOrders(mockDatabaseService.getKitchenOrders());
                            setPopupAlert({
                              type: 'success',
                              title: 'Surat Jalan Berhasil Dibuat!',
                              message: `Surat Jalan ${newDO.do_number} berhasil dibuat. Klik tombol SJ: ${newDO.do_number} untuk melihat atau mencetak dokumen.`,
                            });
                          }}
                          className="flex-1 py-1.5 px-3 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer flex items-center justify-center gap-1"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>{ko.linked_do_number ? `SJ: ${ko.linked_do_number}` : 'Buat Surat Jalan'}</span>
                        </button>
                      )}

                      {/* Invoice: Hanya Akuntan & Owner */}
                      {canAccessInvoices && (
                        ko.status === 'REJECTED' ? (
                          <div className="flex-1 py-1.5 px-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold text-center flex items-center justify-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Invoice Ditolak (Menunggu Edit Admin)</span>
                          </div>
                        ) : (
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
                                  unitPrice: Number(it.selling_price ?? (it as any).selling_unit_price ?? 0) || 0,
                                }))
                              );
                              setIsB2BInvoiceModalOpen(true);
                            }}
                            className="flex-1 py-1.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold cursor-pointer flex items-center justify-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5 text-lime-400" />
                            <span>{ko.linked_invoice_number ? `INV: ${ko.linked_invoice_number}` : 'Terbitkan Invoice'}</span>
                          </button>
                        )
                      )}

                      {/* Edit Ulang Pesanan: Hanya Admin & Owner */}
                      {canAccessDeliveries && !isDistributor && (ko.status === 'REJECTED' || !isLinkedPaid) && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingKitchenOrderId(ko.id);
                            setKoKitchenName(ko.kitchen_name);
                            setKoKitchenPhone(ko.kitchen_phone || '-');
                            setKoKitchenAddress(ko.kitchen_address);
                            setKoWeekLabel(ko.week_label);
                            setKoTargetDate(ko.delivery_target_date);
                            setKoNotes(ko.notes || '');
                            setKoItems(
                              ko.items.map((it) => ({
                                productId: it.product_id,
                                quantity: it.quantity,
                                sellingPrice: Number(it.selling_price ?? (it as any).selling_unit_price ?? 0) || 0,
                                deliveryDate: it.delivery_date || ko.delivery_target_date,
                              }))
                            );
                            setIsKitchenOrderModalOpen(true);
                          }}
                          className={`py-1.5 px-3 rounded-xl font-bold cursor-pointer flex items-center justify-center gap-1 ${
                            ko.status === 'REJECTED'
                              ? 'flex-1 bg-rose-600 hover:bg-rose-700 text-white'
                              : 'bg-amber-100 hover:bg-amber-200 text-amber-900'
                          }`}
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>{ko.status === 'REJECTED' ? 'Perbaiki & Ajukan Ulang' : 'Edit Ulang'}</span>
                        </button>
                      )}

                      {/* Akuntan / Owner: Approve dulu (status tetap BELUM LUNAS), baru Tandai Lunas */}
                      {canAccessInvoices && ko.status !== 'REJECTED' && !isLinkedPaid && (
                        <>
                          {ko.status === 'REQUESTED' ? (
                            <button
                              type="button"
                              onClick={() => handleApproveKitchenOrder(ko, linkedSale)}
                              className="py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer flex items-center justify-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          ) : (
                            linkedSale && (
                              <button
                                type="button"
                                onClick={() => handleToggleMarkPaid(linkedSale)}
                                className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer flex items-center justify-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Tandai Lunas</span>
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setRejectingKitchenOrder(ko);
                              setRejectReasonText('');
                            }}
                            className="py-1.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer flex items-center justify-center gap-1"
                          >
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Tolak</span>
                          </button>
                        </>
                      )}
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

      {/* Tab 4: Returan Pengiriman (dari Distributor Lapangan -> Tindak Lanjut Admin & Akuntan) */}
      {activeTab === 'returns' && (
        <div className="space-y-3">
          {(() => {
            const q = searchQuery.trim().toLowerCase();
            const allReturns = deliveryOrders
              .flatMap((d) =>
                (d.complaints || []).map((c) => ({
                  ...c,
                  customer_name: d.customer_name,
                  driver_name: d.driver_name,
                  delivery_date: d.delivery_date,
                }))
              )
              .filter(
                (c) =>
                  !q ||
                  c.do_number.toLowerCase().includes(q) ||
                  c.customer_name.toLowerCase().includes(q) ||
                  c.item_name.toLowerCase().includes(q) ||
                  c.description.toLowerCase().includes(q)
              )
              .sort((a, b) => (b.reported_at || '').localeCompare(a.reported_at || ''));

            if (allReturns.length === 0) {
              return (
                <div className="p-10 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-400">
                  Belum ada laporan returan / keluhan pengiriman dari distributor lapangan.
                </div>
              );
            }

            return allReturns.map((c) => (
              <div key={c.id} className="p-4 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <span className="font-mono font-bold text-slate-900">{c.do_number}</span> &bull;{' '}
                    <span className="font-bold text-slate-800">{c.customer_name}</span> &bull;{' '}
                    <span className="text-rose-700 font-bold">
                      {c.issue_type || 'RETURAN'} ({c.item_name} x{c.qty_affected})
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                      c.status === 'RESOLVED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    {c.status === 'RESOLVED' ? 'SELESAI (AKUNTAN)' : 'OPEN (BUTUH TINDAK LANJUT)'}
                  </span>
                </div>

                <p className="text-slate-700">{c.description}</p>
                <div className="text-[11px] text-slate-400">
                  Dilaporkan oleh <strong className="text-slate-600">{c.reported_by}</strong> &bull;{' '}
                  {new Date(c.reported_at).toLocaleString('id-ID')}
                </div>

                {c.photo_url && (
                  <div className="pt-1">
                    <div className="text-[10px] font-bold uppercase text-slate-500 mb-1">Foto Bukti Returan:</div>
                    <button
                      type="button"
                      onClick={() => setPreviewReturnPhoto(c.photo_url || null)}
                      className="inline-block rounded-lg overflow-hidden border border-slate-300 hover:border-lime-500 cursor-pointer"
                      title="Klik untuk perbesar foto returan"
                    >
                      <img src={c.photo_url} alt="Foto Returan" className="h-28 w-36 object-cover" />
                    </button>
                  </div>
                )}

                {c.status === 'OPEN' && c.resolution_note && (
                  <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200 text-[11px] text-blue-800">
                    <strong>Tindak Lanjut Admin:</strong> {c.resolution_note}
                  </div>
                )}

                {c.status === 'RESOLVED' && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800">
                    <strong>Penyesuaian Akuntan ({c.resolved_by}):</strong> {c.resolution_note}
                    {c.loss_amount ? ` • Beban 5-104: Rp ${c.loss_amount.toLocaleString('id-ID')}` : ''}
                  </div>
                )}

                {canAccessDeliveries && c.status === 'OPEN' && (
                  adminFollowupId === c.id ? (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-600">
                        Catatan Tindak Lanjut Admin (untuk diteruskan ke Akuntan):
                      </label>
                      <input
                        type="text"
                        value={adminFollowupNote}
                        onChange={(e) => setAdminFollowupNote(e.target.value)}
                        placeholder="Misal: Barang pengganti sudah dikirim / ajukan potong tagihan ke Akuntan..."
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const note = adminFollowupNote.trim();
                            if (!note) return;
                            await fetch(`/api/delivery-complaints/${encodeURIComponent(c.id)}/admin-followup`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ admin_note: `${currentUser.name}: ${note}` }),
                            }).catch(() => {});
                            await mockDatabaseService.syncWithDatabase();
                            setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                            setAdminFollowupId(null);
                            setAdminFollowupNote('');
                            setPopupAlert({
                              type: 'success',
                              title: 'Tindak Lanjut Admin Tersimpan',
                              message: `Catatan tindak lanjut untuk ${c.do_number} sudah disimpan & diteruskan ke Akuntan.`,
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                        >
                          Simpan Tindak Lanjut Admin
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdminFollowupId(null)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 font-semibold cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setAdminFollowupId(c.id);
                        setAdminFollowupNote(c.resolution_note || '');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Edit className="w-3.5 h-3.5 text-lime-400" />
                      <span>{c.resolution_note ? 'Edit Tindak Lanjut Admin' : 'Tindak Lanjut Admin'}</span>
                    </button>
                  )
                )}
              </div>
            ));
          })()}
        </div>
      )}

      {previewReturnPhoto && (
        <div
          className="fixed inset-0 z-120 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          onClick={() => setPreviewReturnPhoto(null)}
        >
          <div
            className="bg-white rounded-2xl p-4 max-w-2xl w-full shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-slate-900">Foto Bukti Returan Lapangan</h4>
              <button
                type="button"
                onClick={() => setPreviewReturnPhoto(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewReturnPhoto}
              alt="Foto Returan"
              className="w-full max-h-[70vh] object-contain rounded-xl border border-slate-200 bg-slate-50"
            />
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

                <div>
                  <label className="block text-rose-700 font-semibold mb-1">
                    Catatan Returan / Selisih Barang (Dicetak di Surat Jalan):
                  </label>
                  <textarea
                    rows={2}
                    value={revisionReturnNotes}
                    onChange={(e) => setRevisionReturnNotes(e.target.value)}
                    placeholder="Kosongkan jika tidak ada returan. Contoh: Retur Telur 2 kg (pecah), minta diganti..."
                    className="w-full px-3 py-2 rounded-xl bg-rose-50/50 border border-rose-200 text-slate-900 focus:bg-white focus:outline-none focus:border-rose-500"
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
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-slate-700 font-semibold">
                      Koreksi Kuantitas &amp; Muatan Barang (Revisi):
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const usedIds = new Set(revisionItems.map((i) => i.product_id));
                        const nextProd = products.find((p) => !usedIds.has(p.id)) || products[0];
                        setRevisionItems([
                          ...revisionItems,
                          {
                            product_id: nextProd?.id || `custom-${Date.now()}`,
                            product_name: nextProd?.name || '',
                            quantity: 1,
                            unit: nextProd?.unit || 'pcs',
                          },
                        ]);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Barang Lain</span>
                    </button>
                  </div>
                  <div className="space-y-2">
                    {revisionItems.map((item, idx) => (
                      <div key={idx} className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2">
                        <div className="flex-1 min-w-0">
                          {products.length > 0 ? (
                            <select
                              value={products.some((p) => p.id === item.product_id) ? item.product_id : ''}
                              onChange={(e) => {
                                const selected = products.find((p) => p.id === e.target.value);
                                if (!selected) return;
                                const updated = [...revisionItems];
                                updated[idx] = {
                                  ...updated[idx],
                                  product_id: selected.id,
                                  product_name: selected.name,
                                  unit: selected.unit,
                                };
                                setRevisionItems(updated);
                              }}
                              className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800"
                            >
                              {!products.some((p) => p.id === item.product_id) && (
                                <option value="">{item.product_name || 'Pilih Barang...'}</option>
                              )}
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.unit})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={item.product_name}
                              onChange={(e) => {
                                const updated = [...revisionItems];
                                updated[idx].product_name = e.target.value;
                                setRevisionItems(updated);
                              }}
                              placeholder="Nama barang..."
                              className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800"
                            />
                          )}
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
                            className="w-full px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-center font-bold"
                          />
                        </div>
                        <div className="w-16 text-slate-500 font-medium text-[11px] truncate text-center">
                          {item.unit}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (revisionItems.length <= 1) return;
                            setRevisionItems(revisionItems.filter((_, i) => i !== idx));
                          }}
                          disabled={revisionItems.length <= 1}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                          title="Hapus baris barang"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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
                  const ko = kitchenOrders.find((x) => x.id === b2bLinkedKitchenOrderId);
                  let linkedDoNum = ko?.linked_do_number;
                  if (ko && !linkedDoNum) {
                    const autoDO = mockDatabaseService.createDeliveryOrder({
                      saleId: newSale.id,
                      saleReceiptNumber: newSale.receipt_number,
                      customerName: b2bCustomerName,
                      customerPhone: b2bCustomerPhone,
                      shippingAddress: b2bCustomerAddress,
                      driverName: 'Sodik (Distribusi)',
                      vehicleNumber: 'R-8921-DA',
                      deliveryDate: ko.delivery_target_date,
                      notes: `Otomatis terbit dari Invoice ${newSale.receipt_number} (${ko.order_number})`,
                      items: saleItems.map((it) => ({
                        product_id: it.product.id,
                        product_name: it.product.name,
                        quantity: it.quantity,
                        unit: it.product.unit,
                      })),
                    });
                    linkedDoNum = autoDO.do_number;
                    setDeliveryOrders(mockDatabaseService.getDeliveryOrders());
                  }
                  mockDatabaseService.updateKitchenOrder(b2bLinkedKitchenOrderId, {
                    status: 'INVOICED',
                    linked_invoice_number: newSale.receipt_number,
                    ...(linkedDoNum ? { linked_do_number: linkedDoNum } : {}),
                  });
                  setKitchenOrders(mockDatabaseService.getKitchenOrders());
                }

                setSales(mockDatabaseService.getSales());
                setIsB2BInvoiceModalOpen(false);
                setPopupAlert({
                  type: 'success',
                  title: 'Invoice Terbit & Surat Jalan Siap di Admin!',
                  message: `Invoice ${newSale.receipt_number} berhasil diterbitkan (${b2bPaymentMethod === 'CREDIT' ? 'BELUM LUNAS' : 'LUNAS'}) dan Surat Jalan otomatis tersedia di modul Admin.`,
                });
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

      {isKitchenOrderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingKitchenOrderId ? 'Edit Ulang Pesanan Dapur MBG' : 'Catat Pesanan Mingguan Dapur MBG'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {editingKitchenOrderId
                    ? 'Perbaiki bahan/qty pesanan yang ditolak Akuntan, lalu kirim ulang sebagai Invoice Belum Lunas.'
                    : 'Pesanan yang disimpan langsung menerbitkan Invoice berstatus BELUM LUNAS ke Akuntan.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsKitchenOrderModalOpen(false);
                  setEditingKitchenOrderId(null);
                }}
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

                const derivedTargetDate =
                  items
                    .map((i) => i.delivery_date)
                    .filter(Boolean)
                    .sort()[0] || koTargetDate;

                if (editingKitchenOrderId) {
                  const existingOrder = kitchenOrders.find((x) => x.id === editingKitchenOrderId);
                  const totalEst = items.reduce((s, it) => s + (it.estimated_cost || 0) * (it.quantity || 0), 0);
                  const totalSell = items.reduce((s, it) => s + (it.selling_price || 0) * (it.quantity || 0), 0);

                  mockDatabaseService.updateKitchenOrder(editingKitchenOrderId, {
                    kitchen_name: koKitchenName,
                    kitchen_phone: koKitchenPhone,
                    kitchen_address: koKitchenAddress,
                    week_label: koWeekLabel,
                    delivery_target_date: derivedTargetDate,
                    items,
                    total_estimated_cost: totalEst,
                    total_selling_amount: totalSell,
                    notes: koNotes || undefined,
                    status: 'REQUESTED',
                    rejection_reason: '',
                  });

                  if (existingOrder?.linked_invoice_number) {
                    const linkedSale = sales.find((s) => s.receipt_number === existingOrder.linked_invoice_number);
                    if (linkedSale) {
                      const updatedSaleItems = items.map((it, idx) => ({
                        id: `si-${Date.now()}-${idx}`,
                        product_id: it.product_id,
                        product_name: it.product_name,
                        quantity: it.quantity,
                        unit_price: it.selling_price,
                        unit_cogs: it.estimated_cost,
                        subtotal: it.selling_price * it.quantity,
                      }));
                      mockDatabaseService.updateSaleDetails(linkedSale.id, {
                        items: updatedSaleItems,
                        subtotal_amount: totalSell,
                        grand_total: totalSell,
                        total_cogs: totalEst,
                        customer_name: koKitchenName,
                        customer_phone: koKitchenPhone,
                        customer_address: koKitchenAddress,
                        due_date: derivedTargetDate,
                        notes: `Pesanan ${existingOrder.order_number} (${koWeekLabel})`,
                      });
                    }
                  }
                } else {
                  const createdOrder = mockDatabaseService.createKitchenOrder({
                    kitchenName: koKitchenName,
                    kitchenPhone: koKitchenPhone,
                    kitchenAddress: koKitchenAddress,
                    weekLabel: koWeekLabel,
                    deliveryTargetDate: derivedTargetDate,
                    items,
                    notes: koNotes || undefined,
                    createdBy: currentUser.name,
                  });

                  const saleLineItems = koItems
                    .map((it) => {
                      const p = products.find((x) => x.id === it.productId);
                      if (!p) return null;
                      return {
                        product: p,
                        quantity: Number(it.quantity) || 1,
                        customUnitPrice: Number(it.sellingPrice) || p.selling_price,
                      };
                    })
                    .filter(Boolean) as { product: typeof products[0]; quantity: number; customUnitPrice: number }[];

                  if (saleLineItems.length > 0) {
                    const newSale = mockDatabaseService.createSale({
                      items: saleLineItems,
                      paymentMethod: 'CREDIT',
                      paidAmount: 0,
                      user: currentUser,
                      customerName: koKitchenName,
                      customerPhone: koKitchenPhone,
                      customerAddress: koKitchenAddress,
                      dueDate: derivedTargetDate,
                      notes: `Pesanan ${createdOrder.order_number} (${koWeekLabel})`,
                    });

                    mockDatabaseService.updateKitchenOrder(createdOrder.id, {
                      status: 'REQUESTED',
                      linked_invoice_number: newSale.receipt_number,
                    });
                  }
                }

                setSales(mockDatabaseService.getSales());
                setKitchenOrders(mockDatabaseService.getKitchenOrders());
                setIsKitchenOrderModalOpen(false);
                setEditingKitchenOrderId(null);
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

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-slate-700 font-semibold">
                    Daftar Kebutuhan Barang, Harga Mark-Up &amp; Tanggal Kirim:
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Beda tanggal = otomatis jadi SJ terpisah per hari
                  </span>
                </div>
                {koItems.map((it, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-12 sm:col-span-4">
                      <label className="block text-[9px] font-semibold text-slate-400 mb-0.5 sm:hidden">Barang</label>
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
                    <div className="col-span-4 sm:col-span-2">
                      <label className="block text-[9px] font-semibold text-slate-400 mb-0.5 sm:hidden">Qty</label>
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
                    <div className="col-span-8 sm:col-span-3">
                      <label className="block text-[9px] font-semibold text-slate-400 mb-0.5 sm:hidden">Harga</label>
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
                    <div className="col-span-10 sm:col-span-2">
                      <label className="block text-[9px] font-semibold text-slate-400 mb-0.5 sm:hidden">Tgl Kirim</label>
                      <input
                        type="date"
                        value={it.deliveryDate || koTargetDate}
                        onChange={(e) => {
                          const next = [...koItems];
                          next[idx].deliveryDate = e.target.value;
                          setKoItems(next);
                        }}
                        className="w-full px-1.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-mono"
                        title="Tanggal pengiriman item ini"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1 flex justify-end">
                      {koItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setKoItems(koItems.filter((_, i) => i !== idx))}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Hapus baris"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const p = products[0];
                    setKoItems([
                      ...koItems,
                      {
                        productId: p?.id || '',
                        quantity: 1,
                        sellingPrice: p?.selling_price || 0,
                        deliveryDate: koTargetDate,
                      },
                    ]);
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
                  onClick={() => {
                    setIsKitchenOrderModalOpen(false);
                    setEditingKitchenOrderId(null);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                >
                  {editingKitchenOrderId ? 'Simpan & Kirim Ulang ke Akuntan' : 'Simpan & Terbitkan Invoice (Belum Lunas)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {rejectingKitchenOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-rose-700 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Tolak &amp; Kembalikan ke Admin</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {rejectingKitchenOrder.order_number} &bull; {rejectingKitchenOrder.kitchen_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRejectingKitchenOrder(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!rejectReasonText.trim()) return;
                mockDatabaseService.updateKitchenOrder(rejectingKitchenOrder.id, {
                  status: 'REJECTED',
                  rejection_reason: rejectReasonText.trim(),
                });
                setKitchenOrders(mockDatabaseService.getKitchenOrders());
                setRejectingKitchenOrder(null);
                setRejectReasonText('');
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Alasan Penolakan / Bahan yang Perlu Diedit Admin:
                </label>
                <textarea
                  required
                  rows={3}
                  value={rejectReasonText}
                  onChange={(e) => setRejectReasonText(e.target.value)}
                  placeholder="Contoh: Kurang bahan yang dipesan, tambahkan minyak goreng 20 pouch..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectingKitchenOrder(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  Kembalikan ke Admin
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

      <PopupAlertModal alert={popupAlert} onClose={() => setPopupAlert(null)} />
    </div>
  );
};
