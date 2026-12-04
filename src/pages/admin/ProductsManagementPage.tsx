import React, { useState } from 'react';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Barcode,
  Layers,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  Boxes,
  Filter,
  Download,
  Printer,
} from 'lucide-react';
import { Product, User } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RupiahInput } from '../../components/common/RupiahInput';
import { PopupAlertModal } from '../../components/common/PopupAlertModal';

interface ProductsManagementPageProps {
  currentUser: User;
}

export const ProductsManagementPage: React.FC<ProductsManagementPageProps> = ({ currentUser }) => {
  const isOwnerReadOnly = false;
  const isAccountantOnlyPrice = currentUser.role === 'accountant';
  const canManageProducts = currentUser.role === 'admin' || currentUser.role === 'owner';
  const canManageSellingPrice = currentUser.role === 'accountant' || currentUser.role === 'owner';
  const [products, setProducts] = useState<Product[]>(() => mockDatabaseService.getProducts());
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stockStatusFilter, setStockStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');

  // Modal State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('Sembako');
  const [unit, setUnit] = useState('pcs');
  const [costPrice, setCostPrice] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [minStockAlert, setMinStockAlert] = useState<number>(5);

  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const categories = ['ALL', ...Array.from(new Set(products.map((p) => p.category)))];

  const filteredProducts = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.barcode.includes(search);
    const matchCat = selectedCategory === 'ALL' || p.category === selectedCategory;

    let matchStock = true;
    if (stockStatusFilter === 'IN_STOCK') matchStock = p.current_stock > p.min_stock_alert;
    if (stockStatusFilter === 'LOW_STOCK') matchStock = p.current_stock > 0 && p.current_stock <= p.min_stock_alert;
    if (stockStatusFilter === 'OUT_OF_STOCK') matchStock = p.current_stock <= 0;

    return matchSearch && matchCat && matchStock;
  });

  const handleOpenAdd = () => {
    setEditingProduct(null);
    setName('');
    const randomSku = `SKU-${Date.now().toString().slice(-4)}`;
    setSku(randomSku);
    setBarcode(`899${Date.now().toString().slice(-10)}`);
    setCategory('Sembako');
    setUnit('pcs');
    setCostPrice(0);
    setSellingPrice(0);
    setMinStockAlert(5);
    setNotification(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (prod: Product) => {
    setEditingProduct(prod);
    setName(prod.name);
    setSku(prod.sku);
    setBarcode(prod.barcode);
    setCategory(prod.category);
    setUnit(prod.unit);
    setCostPrice(prod.cost_price);
    setSellingPrice(prod.selling_price);
    setMinStockAlert(prod.min_stock_alert);
    setNotification(null);
    setIsFormOpen(true);
  };

  const handleDelete = (prod: Product) => {
    if (isOwnerReadOnly) return;
    if (prod.current_stock > 0) {
      setNotification({
        type: 'error',
        message: `Produk "${prod.name}" masih memiliki stok fisik (${prod.current_stock} ${prod.unit}). Sesuaikan stok ke 0 terlebih dahulu sebelum menghapus master.`,
      });
      return;
    }
    if (window.confirm(`Yakin ingin menghapus permanen master produk "${prod.name}"?`)) {
      const res = mockDatabaseService.deleteProduct(prod.id);
      if (res.success) {
        setProducts(mockDatabaseService.getProducts());
        setNotification({ type: 'success', message: res.message });
      } else {
        setNotification({ type: 'error', message: res.message });
      }
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNotification({ type: 'error', message: 'Nama produk/barang wajib diisi.' });
      return;
    }
    if (!sku.trim()) {
      setNotification({ type: 'error', message: 'Kode SKU barang wajib diisi.' });
      return;
    }
    if (sellingPrice < costPrice) {
      if (!window.confirm('Peringatan: Harga jual lebih rendah dari HPP (biaya beli). Tetap simpan?')) {
        return;
      }
    }

    const payload: Product = {
      id: editingProduct ? editingProduct.id : `prd-${Date.now()}`,
      name: name.trim(),
      sku: sku.trim(),
      barcode: barcode.trim() || sku.trim(),
      category: category.trim() || 'Umum',
      unit: unit.trim() || 'pcs',
      cost_price: Number(costPrice) || 0,
      selling_price: Number(sellingPrice) || 0,
      current_stock: editingProduct ? editingProduct.current_stock : 0,
      min_stock_alert: Number(minStockAlert) || 5,
    };

    mockDatabaseService.saveProduct(payload);
    setProducts(mockDatabaseService.getProducts());
    setNotification({
      type: 'success',
      message: `Master produk "${payload.name}" berhasil ${editingProduct ? 'diperbarui' : 'ditambahkan'}!`,
    });
    setIsFormOpen(false);
  };

  const totalSKUs = products.length;
  const totalPhysicalUnits = products.reduce((acc, curr) => acc + curr.current_stock, 0);
  const totalValuation = products.reduce((acc, curr) => acc + curr.current_stock * curr.cost_price, 0);

  const handleExportStockExcel = () => {
    const headers = [
      'SKU',
      'Barcode',
      'Nama Barang',
      'Kategori',
      'Satuan',
      'HPP (Rp)',
      ...(canManageSellingPrice ? ['Harga Jual (Rp)'] : []),
      'Stok Sistem',
      'Batas Min',
      'Stok Fisik (Cross-Check)',
    ];
    const rows = [
      headers,
      ...filteredProducts.map((p) => [
        p.sku,
        p.barcode,
        p.name.replace(/"/g, '""'),
        p.category,
        p.unit,
        String(p.cost_price || 0),
        ...(canManageSellingPrice ? [String(p.selling_price || 0)] : []),
        String(p.current_stock || 0),
        String(p.min_stock_alert || 0),
        '',
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Data-Stok-CrossCheck-SCS-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportStockPDF = () => {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    const today = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const rowsHtml = filteredProducts
      .map(
        (p, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td style="font-family:monospace">${p.sku}</td>
        <td><strong>${p.name}</strong></td>
        <td style="text-align:center">${p.category}</td>
        <td style="text-align:center">${p.unit}</td>
        <td style="text-align:right;font-family:monospace">Rp ${p.cost_price.toLocaleString('id-ID')}</td>
        <td style="text-align:center;font-weight:bold">${p.current_stock}</td>
        <td style="text-align:center">________</td>
        <td></td>
      </tr>`
      )
      .join('');

    win.document.write(`<!doctype html><html><head><title>Data Stok Gudang - SCS Banjarnegara</title>
      <style>
        @page { size: A4 portrait; margin: 12mm 14mm; }
        body { font-family: system-ui, sans-serif; color: #000; background: #fff; font-size: 11px; margin: 0; }
        .head { display: flex; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th, td { border: 1px solid #000; padding: 6px 8px; }
        th { background: #f3f3f3; text-transform: uppercase; font-size: 10px; }
        .signs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 36px; text-align: center; }
        .line { margin-top: 56px; border-top: 1px solid #000; display: inline-block; min-width: 160px; padding-top: 4px; font-weight: bold; }
      </style></head><body>
      <div class="head">
        <div><strong style="font-size:15px">SCS BANJARNEGARA</strong><br/>Laporan Data Stok Barang (Cross-Check Fisik)</div>
        <div style="text-align:right">Tanggal: ${today}<br/>Total SKU: ${filteredProducts.length}</div>
      </div>
      <table>
        <thead><tr>
          <th style="width:28px">No</th><th>SKU</th><th>Nama Barang</th><th>Kategori</th><th>Satuan</th>
          <th>HPP</th><th>Stok Sistem</th><th>Stok Fisik</th><th>Catatan Selisih</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="signs">
        <div>Admin Gudang,<br/><span class="line">Admin Gudang</span></div>
        <div>Pemeriksa / Akuntan,<br/><span class="line">Pemeriksa</span></div>
      </div>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-slate-700" />
            Master Data Barang &amp; Katalog Produk
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Kelola master data produk (CRUD), penetapan HPP Moving Average, harga jual POS, dan ambang batas stok minimum.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportStockExcel}
            className="px-3 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            title="Unduh data stok untuk cross-check di Excel"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor Excel</span>
          </button>
          <button
            type="button"
            onClick={handleExportStockPDF}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
            title="Cetak / Simpan PDF lembar cross-check stok A4"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Ekspor PDF</span>
          </button>
          {canManageProducts && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Produk Baru</span>
            </button>
          )}
        </div>
      </div>

      <PopupAlertModal alert={notification} onClose={() => setNotification(null)} />

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Jenis SKU</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{totalSKUs}</div>
          <span className="text-[11px] text-slate-400">Item aktif dalam sistem</span>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Fisik Unit</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{totalPhysicalUnits}</div>
          <span className="text-[11px] text-slate-400">Total persediaan di gudang/toko</span>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Valuasi Persediaan (HPP)</span>
            <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            Rp {totalValuation.toLocaleString('id-ID')}
          </div>
          <span className="text-[11px] text-slate-400">Nilai aset buku besar (1-104)</span>
        </div>
      </div>

      {/* Product Catalog Card with Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Search & Filter Header */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/50">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari berdasarkan nama barang, SKU, atau scan barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-800"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
            {/* Status Dropdown Filter */}
            <div className="flex items-center gap-1.5 text-xs mr-2">
              <span className="text-slate-500 flex items-center gap-1 font-semibold text-[11px]">
                <Filter className="w-3.5 h-3.5" />
                Status:
              </span>
              <select
                value={stockStatusFilter}
                onChange={(e) => setStockStatusFilter(e.target.value as any)}
                className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 shadow-2xs focus:outline-none focus:border-slate-800"
              >
                <option value="ALL">Semua Status Stok</option>
                <option value="IN_STOCK">Stok Tersedia Aman</option>
                <option value="LOW_STOCK">Menipis (≤ Batas Min)</option>
                <option value="OUT_OF_STOCK">Habis (0 Unit)</option>
              </select>
            </div>

            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white font-semibold shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-medium uppercase tracking-wider text-[10px]">
                <th className="px-5 py-3">Barang / SKU</th>
                <th className="px-4 py-3">Kategori</th>
                <th className="px-4 py-3 text-right">HPP (Biaya Beli)</th>
                {canManageSellingPrice && (
                  <>
                    <th className="px-4 py-3 text-right">Harga Jual</th>
                    <th className="px-4 py-3 text-right">Margin / Profit</th>
                  </>
                )}
                <th className="px-4 py-3 text-center">Stok Fisik</th>
                {(canManageProducts || isAccountantOnlyPrice) && <th className="px-5 py-3 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Tidak ada produk yang cocok dengan pencarian.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const margin = p.selling_price - p.cost_price;
                  const marginPct = p.selling_price > 0 ? ((margin / p.selling_price) * 100).toFixed(0) : '0';
                  const isLow = p.current_stock <= p.min_stock_alert;

                  const handleExportStockExcel = () => {
    const headers = [
      'SKU',
      'Barcode',
      'Nama Barang',
      'Kategori',
      'Satuan',
      'HPP (Rp)',
      ...(canManageSellingPrice ? ['Harga Jual (Rp)'] : []),
      'Stok Sistem',
      'Batas Min',
      'Stok Fisik (Cross-Check)',
    ];
    const rows = [
      headers,
      ...filteredProducts.map((p) => [
        p.sku,
        p.barcode,
        p.name.replace(/"/g, '""'),
        p.category,
        p.unit,
        String(p.cost_price || 0),
        ...(canManageSellingPrice ? [String(p.selling_price || 0)] : []),
        String(p.current_stock || 0),
        String(p.min_stock_alert || 0),
        '',
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Data-Stok-CrossCheck-SCS-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportStockPDF = () => {
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      window.print();
      return;
    }
    const today = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const rowsHtml = filteredProducts
      .map(
        (p, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td style="font-family:monospace">${p.sku}</td>
        <td><strong>${p.name}</strong></td>
        <td style="text-align:center">${p.category}</td>
        <td style="text-align:center">${p.unit}</td>
        <td style="text-align:right;font-family:monospace">Rp ${p.cost_price.toLocaleString('id-ID')}</td>
        <td style="text-align:center;font-weight:bold">${p.current_stock}</td>
        <td style="text-align:center">________</td>
        <td></td>
      </tr>`
      )
      .join('');

    win.document.write(`<!doctype html><html><head><title>Data Stok Gudang - SCS Banjarnegara</title>
      <style>
        @page { size: A4 portrait; margin: 12mm 14mm; }
        body { font-family: system-ui, sans-serif; color: #000; background: #fff; font-size: 11px; margin: 0; }
        .head { display: flex; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 12px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        th, td { border: 1px solid #000; padding: 6px 8px; }
        th { background: #f3f3f3; text-transform: uppercase; font-size: 10px; }
        .signs { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 36px; text-align: center; }
        .line { margin-top: 56px; border-top: 1px solid #000; display: inline-block; min-width: 160px; padding-top: 4px; font-weight: bold; }
      </style></head><body>
      <div class="head">
        <div><strong style="font-size:15px">SCS BANJARNEGARA</strong><br/>Laporan Data Stok Barang (Cross-Check Fisik)</div>
        <div style="text-align:right">Tanggal: ${today}<br/>Total SKU: ${filteredProducts.length}</div>
      </div>
      <table>
        <thead><tr>
          <th style="width:28px">No</th><th>SKU</th><th>Nama Barang</th><th>Kategori</th><th>Satuan</th>
          <th>HPP</th><th>Stok Sistem</th><th>Stok Fisik</th><th>Catatan Selisih</th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="signs">
        <div>Admin Gudang,<br/><span class="line">Admin Gudang</span></div>
        <div>Pemeriksa / Akuntan,<br/><span class="line">Pemeriksa</span></div>
      </div>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  };

  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>SKU: {p.sku}</span>
                          <span>&bull;</span>
                          <span className="flex items-center gap-1">
                            <Barcode className="w-3 h-3 text-slate-400" />
                            {p.barcode}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium text-[11px]">
                          {p.category}
                        </span>
                        <span className="text-slate-400 text-[11px] ml-1">/{p.unit}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-700 tabular-nums">
                        Rp {p.cost_price.toLocaleString('id-ID')}
                      </td>
                      {canManageSellingPrice && (
                        <>
                          <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                            {p.selling_price > 0 ? (
                              `Rp ${p.selling_price.toLocaleString('id-ID')}`
                            ) : (
                              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-sans text-[10px] font-bold">
                                Perlu Harga Jual
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <span className={`font-mono text-[11px] font-semibold tabular-nums ${margin >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                              +Rp {margin.toLocaleString('id-ID')} ({marginPct}%)
                            </span>
                          </td>
                        </>
                      )}
                      <td className="px-4 py-3.5 text-center">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] tabular-nums ${
                            p.current_stock === 0
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : isLow
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {p.current_stock} {p.unit}
                        </span>
                      </td>
                      {(canManageProducts || isAccountantOnlyPrice) && (
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isAccountantOnlyPrice ? (
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(p)}
                                className="px-2.5 py-1 rounded-lg border border-lime-300 bg-lime-50 hover:bg-lime-100 text-lime-950 font-semibold text-[11px] cursor-pointer transition-colors inline-flex items-center gap-1"
                                title="Atur Harga Jual"
                              >
                                <Edit2 className="w-3 h-3" />
                                <span>Harga Jual</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(p)}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                                  title="Edit Master Produk"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(p)}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer transition-colors"
                                  title="Hapus Master Produk"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Package className="w-4 h-4 text-slate-700" />
                {editingProduct ? 'Edit Informasi Produk' : 'Tambah Produk / Barang Baru'}
              </h3>
              <button
                onClick={() => setIsFormOpen(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
              {isAccountantOnlyPrice ? (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="font-bold text-slate-900 text-sm">{name}</div>
                    <div className="text-[11px] font-mono text-slate-500">
                      SKU: {sku} &bull; {category} / {unit} &bull; HPP: Rp {costPrice.toLocaleString('id-ID')}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Harga Jual (Rp) *
                    </label>
                    <RupiahInput
                      required
                      value={sellingPrice}
                      onChange={setSellingPrice}
                      className="w-full px-3 py-2.5 rounded-xl bg-white border border-lime-400 text-slate-900 font-mono text-right font-bold focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Nama Barang / Produk *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: Beras Ramos Super 5Kg"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-800"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Kode SKU Barang *
                      </label>
                      <input
                        type="text"
                        required
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Barcode EAN/UPC
                      </label>
                      <input
                        type="text"
                        value={barcode}
                        onChange={(e) => setBarcode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Kategori Barang
                      </label>
                      <input
                        type="text"
                        placeholder="Sembako, Minuman, dsb"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Satuan Unit
                      </label>
                      <input
                        type="text"
                        placeholder="pcs, karung, pouch, kg"
                        value={unit}
                        onChange={(e) => setUnit(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        HPP / Biaya Beli Dasar (Rp)
                      </label>
                      <RupiahInput
                        value={costPrice}
                        onChange={setCostPrice}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-right focus:outline-none focus:border-slate-800"
                      />
                    </div>
                    {canManageSellingPrice && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Harga Jual (Rp) *
                        </label>
                        <RupiahInput
                          required
                          value={sellingPrice}
                          onChange={setSellingPrice}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono text-right font-bold focus:outline-none focus:border-slate-800"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Ambang Batas Peringatan Stok Minimum (Alert)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={minStockAlert}
                      onChange={(e) => setMinStockAlert(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-slate-800"
                    />
                  </div>
                </>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold shadow-xs cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
