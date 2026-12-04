import React, { useState } from 'react';
import {
  Package,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Check,
  AlertCircle,
  Barcode,
  Layers,
  ArrowUpDown,
} from 'lucide-react';
import { Product, User } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RupiahInput } from '../common/RupiahInput';

interface ProductManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User;
  onProductsChanged?: () => void;
}

export const ProductManagementModal: React.FC<ProductManagementModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onProductsChanged,
}) => {
  const isReadOnly = currentUser.role === 'owner';
  const canManageSellingPrice = currentUser.role === 'accountant' || currentUser.role === 'owner';
  const [products, setProducts] = useState<Product[]>(() => mockDatabaseService.getProducts());
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  // Form modal/drawer state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('Sembako');
  const [unit, setUnit] = useState('pcs');
  const [costPrice, setCostPrice] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [minStockAlert, setMinStockAlert] = useState<number>(5);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const categories = ['ALL', ...Array.from(new Set(products.map((p) => p.category)))];

  const filtered = products.filter((p) => {
    const matchSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.barcode.includes(search);
    const matchCat = selectedCategory === 'ALL' || p.category === selectedCategory;
    return matchSearch && matchCat;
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
    setErrorMessage(null);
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
    setErrorMessage(null);
    setIsFormOpen(true);
  };

  const handleDelete = (prod: Product) => {
    if (isReadOnly) return;
    if (prod.current_stock > 0) {
      alert(`Tidak dapat menghapus produk "${prod.name}" karena masih memiliki stok fisik (${prod.current_stock} ${prod.unit}).`);
      return;
    }
    if (window.confirm(`Yakin ingin menghapus master produk "${prod.name}"?`)) {
      mockDatabaseService.deleteProduct(prod.id);
      const updated = mockDatabaseService.getProducts();
      setProducts(updated);
      if (onProductsChanged) onProductsChanged();
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMessage('Nama barang wajib diisi!');
      return;
    }
    if (!sku.trim()) {
      setErrorMessage('SKU barang wajib diisi!');
      return;
    }
    if (canManageSellingPrice && sellingPrice < costPrice) {
      if (!window.confirm('Harga jual lebih rendah daripada HPP (biaya beli). Tetap lanjutkan?')) {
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
    const updated = mockDatabaseService.getProducts();
    setProducts(updated);
    if (onProductsChanged) onProductsChanged();
    setIsFormOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Master Data Barang &amp; Produk
              </h2>
              <p className="text-xs text-slate-500">
                Kelola katalog barang, HPP Moving Average, harga jual, dan stok minimum alert
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isReadOnly && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Barang Baru</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="px-6 py-3 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Cari nama barang, SKU, barcode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-800"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCategory(c)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === c
                    ? 'bg-slate-900 text-white font-semibold'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Product List Table */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="px-4 py-3">Produk / Barang</th>
                  <th className="px-3 py-3">Kategori &amp; Satuan</th>
                  <th className="px-3 py-3 text-right">HPP (Beli)</th>
                  <th className="px-3 py-3 text-right">Harga Jual</th>
                  <th className="px-3 py-3 text-center">Stok Fisik</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                      Tidak ada barang yang cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  filtered.map((p) => {
                    const isLowStock = p.current_stock <= p.min_stock_alert;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{p.name}</div>
                          <div className="text-[11px] font-mono text-slate-400 flex items-center gap-2 mt-0.5">
                            <span>SKU: {p.sku}</span>
                            <span>&bull;</span>
                            <span className="flex items-center gap-1">
                              <Barcode className="w-3 h-3" />
                              {p.barcode}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-slate-600">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium text-[11px]">
                            {p.category}
                          </span>
                          <span className="text-[11px] text-slate-400 ml-1.5">/{p.unit}</span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-medium text-slate-700 tabular-nums">
                          Rp {p.cost_price.toLocaleString('id-ID')}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                          Rp {p.selling_price.toLocaleString('id-ID')}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded font-mono font-bold text-[11px] tabular-nums ${
                              p.current_stock === 0
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : isLowStock
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {p.current_stock} {p.unit}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(p)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
                              title="Edit Data Produk"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {!isReadOnly && (
                              <button
                                type="button"
                                onClick={() => handleDelete(p)}
                                className="p-1.5 rounded-lg border border-slate-200 hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer transition-colors"
                                title="Hapus Produk"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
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

        {/* Modal Sub-drawer Form for Add / Edit */}
        {isFormOpen && (
          <div className="fixed inset-0 z-60 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingProduct ? 'Edit Informasi Produk' : 'Tambah Produk / Barang Baru'}
                </h3>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Nama Barang / Produk *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Beras Pandan Wangi 5Kg"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      SKU Kode Barang *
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
                      Kategori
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
                      placeholder="pcs, kg, pouch, pack"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-slate-800"
                    />
                  </div>
                </div>

                <div className={canManageSellingPrice ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3'}>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      HPP / Biaya Beli (Rp)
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
                        Harga Jual Kasir (Rp) *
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
                    Batas Peringatan Stok Minimum (Alert)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={minStockAlert}
                    onChange={(e) => setMinStockAlert(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-mono focus:outline-none focus:border-slate-800"
                  />
                </div>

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
                    Simpan Data Produk
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
