import React, { useState } from 'react';
import { Search, Plus, Edit, Trash2, X } from 'lucide-react';
import { User, Product } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { RupiahInput } from '../../components/common/RupiahInput';

interface PosTerminalPageProps {
  currentUser: User;
}

export const PosTerminalPage: React.FC<PosTerminalPageProps> = ({ currentUser }) => {
  const canManageSellingPrice = currentUser.role === 'accountant' || currentUser.role === 'owner';
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [products, setProducts] = useState<Product[]>(() => mockDatabaseService.getProducts());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formSku, setFormSku] = useState('');
  const [formBarcode, setFormBarcode] = useState('');
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Sembako');
  const [formUnit, setFormUnit] = useState('kg');
  const [formCostPrice, setFormCostPrice] = useState<number>(0);
  const [formSellingPrice, setFormSellingPrice] = useState<number>(0);
  const [formStock, setFormStock] = useState<number>(0);
  const [formMinAlert, setFormMinAlert] = useState<number>(5);

  const categories = ['ALL', ...Array.from(new Set(products.map((p) => p.category)))];

  const openAddModal = () => {
    setEditingProduct(null);
    setFormSku(`SKU-${Date.now().toString().slice(-5)}`);
    setFormBarcode(`899${Date.now().toString().slice(-10)}`);
    setFormName('');
    setFormCategory('Sembako');
    setFormUnit('kg');
    setFormCostPrice(0);
    setFormSellingPrice(0);
    setFormStock(0);
    setFormMinAlert(5);
    setIsModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setFormSku(p.sku);
    setFormBarcode(p.barcode);
    setFormName(p.name);
    setFormCategory(p.category);
    setFormUnit(p.unit);
    setFormCostPrice(Number(p.cost_price));
    setFormSellingPrice(Number(p.selling_price));
    setFormStock(Number(p.current_stock));
    setFormMinAlert(Number(p.min_stock_alert));
    setIsModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const product: Product = {
      id: editingProduct ? editingProduct.id : `prd-${Date.now()}`,
      sku: formSku.trim() || `SKU-${Date.now().toString().slice(-5)}`,
      barcode: formBarcode.trim() || `899${Date.now().toString().slice(-10)}`,
      name: formName.trim(),
      category: formCategory.trim() || 'Sembako',
      unit: formUnit.trim() || 'pcs',
      cost_price: Number(formCostPrice) || 0,
      selling_price: Number(formSellingPrice) || 0,
      current_stock: Number(formStock) || 0,
      min_stock_alert: Number(formMinAlert) || 5,
    };

    mockDatabaseService.saveProduct(product);
    setProducts(mockDatabaseService.getProducts());
    setIsModalOpen(false);
  };

  const handleDeleteProduct = (p: Product) => {
    if (!window.confirm(`Yakin ingin menghapus produk "${p.name}"?`)) return;
    mockDatabaseService.deleteProduct(p.id);
    setProducts(mockDatabaseService.getProducts());
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="h-auto lg:h-[calc(100vh-8rem)] flex flex-col gap-4">
      <div className="flex-1 flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs overflow-hidden">
        {/* Search, Category Filter & Add Button */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pb-4 border-b border-slate-200 shrink-0">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Cari nama barang / scan barcode / ketik SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-800 shadow-2xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="px-3.5 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Produk</span>
            </button>
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="flex-1 overflow-y-auto pt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 content-start">
          {filteredProducts.map((p) => {
            const isOutOfStock = p.current_stock <= 0;
            return (
              <div
                key={p.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-400 text-left flex flex-col justify-between transition-all"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-medium text-slate-500">{p.sku}</span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded text-[10px] tabular-nums ${
                        isOutOfStock || p.current_stock <= p.min_stock_alert
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      Stok: {p.current_stock}
                    </span>
                  </div>
                  <h4 className="text-xs font-semibold text-slate-900 mt-2 line-clamp-2 leading-relaxed">
                    {p.name}
                  </h4>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    Modal: Rp {Number(p.cost_price).toLocaleString('id-ID')}
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <div className="whitespace-nowrap min-w-0 truncate">
                    {canManageSellingPrice ? (
                      <>
                        <span className="text-xs font-bold text-slate-900 tabular-nums">
                          Rp {Number(p.selling_price).toLocaleString('id-ID')}
                        </span>
                        <span className="text-[11px] text-slate-400">/{p.unit}</span>
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-slate-600">
                        Satuan: {p.unit}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                      title="Ubah Produk"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p)}
                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                      title="Hapus Produk"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Tambah / Edit Produk */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingProduct ? 'Ubah Data Produk' : 'Tambah Produk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">Nama Produk:</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Beras Ramos 5Kg"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">SKU:</label>
                  <input
                    type="text"
                    required
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Kategori:</label>
                  <input
                    type="text"
                    required
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Satuan:</label>
                  <input
                    type="text"
                    required
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Stok Fisik:</label>
                  <input
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Alert Min:</label>
                  <input
                    type="number"
                    min="0"
                    value={formMinAlert}
                    onChange={(e) => setFormMinAlert(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Harga Modal (Rp):</label>
                  <RupiahInput
                    required
                    value={formCostPrice}
                    onChange={setFormCostPrice}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-right"
                  />
                </div>
                {canManageSellingPrice && (
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Harga Jual (Rp):</label>
                    <RupiahInput
                      required
                      value={formSellingPrice}
                      onChange={setFormSellingPrice}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-right"
                    />
                  </div>
                )}
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
