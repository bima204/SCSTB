import React, { useState } from 'react';
import {
  Store,
  Search,
  Plus,
  Minus,
  Printer,
  CreditCard,
  Banknote,
  X,
  PackageOpen,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { User, Product, Sale } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { DocumentPrintModal } from '../../components/documents/DocumentPrintModal';

interface PosTerminalPageProps {
  currentUser: User;
}

export const PosTerminalPage: React.FC<PosTerminalPageProps> = ({ currentUser }) => {
  const isOwnerReadOnly = false;
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'QRIS'>('CASH');
  const [cashTendered, setCashTendered] = useState<number>(0);
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [isA4InvoiceOpen, setIsA4InvoiceOpen] = useState(false);
  const [mobileActiveTab, setMobileActiveTab] = useState<'catalog' | 'cart'>('catalog');

  const [products, setProducts] = useState<Product[]>(() => mockDatabaseService.getProducts());
  const categories = ['ALL', ...Array.from(new Set(products.map((p) => p.category)))];

  const allZeroStock = products.every((p) => p.current_stock <= 0);

  const handleQuickReceiveDemoStock = () => {
    // Quick populate 25 units each for demo testing
    const prods = mockDatabaseService.getProducts();
    for (const p of prods) {
      p.current_stock = 25;
      mockDatabaseService.saveProduct(p);
    }
    setProducts(mockDatabaseService.getProducts());
    alert('Stok awal berhasil diisi masing-masing 25 unit untuk testing kasir!');
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const cartTotal = cart.reduce((acc, curr) => acc + curr.product.selling_price * curr.quantity, 0);
  const changeAmount = paymentMethod === 'CASH' ? Math.max(0, cashTendered - cartTotal) : 0;

  const handleAddToCart = (product: Product) => {
    if (product.current_stock <= 0) {
      alert('Stok produk habis!');
      return;
    }
    const existing = cart.find((i) => i.product.id === product.id);
    if (existing) {
      if (existing.quantity >= product.current_stock) {
        alert(`Maksimal stok tersedia hanya ${product.current_stock}`);
        return;
      }
      setCart(
        cart.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        )
      );
    } else {
      setCart([...cart, { product, quantity: 1 }]);
    }
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const nextQty = item.quantity + delta;
            if (nextQty > item.product.current_stock) {
              alert(`Maksimal stok: ${item.product.current_stock}`);
              return item;
            }
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as { product: Product; quantity: number }[]
    );
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'CASH' && cashTendered < cartTotal) {
      alert('Jumlah uang tunai yang dibayar kurang!');
      return;
    }

    const sale = mockDatabaseService.createSale({
      items: cart,
      paymentMethod,
      paidAmount: paymentMethod === 'CASH' ? cashTendered : cartTotal,
      user: currentUser,
    });

    setCompletedSale(sale);
    setCart([]);
    setCashTendered(0);
  };

  return (
    <div className="h-auto lg:h-[calc(100vh-8rem)] flex flex-col gap-4">
      {/* Mobile Toggle Bar between Catalog & Cart */}
      <div className="lg:hidden flex items-center p-1 rounded-xl bg-lime-100 border border-lime-200 text-xs">
        <button
          type="button"
          onClick={() => setMobileActiveTab('catalog')}
          className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
            mobileActiveTab === 'catalog'
              ? 'bg-lime-500 text-lime-950 shadow-sm'
              : 'text-lime-800'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>Katalog Produk</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileActiveTab('cart')}
          className={`flex-1 py-2 rounded-lg font-bold transition-all flex items-center justify-center gap-1.5 ${
            mobileActiveTab === 'cart'
              ? 'bg-lime-500 text-lime-950 shadow-sm'
              : 'text-lime-800'
          }`}
        >
          <Store className="w-3.5 h-3.5" />
          <span>Keranjang ({cart.length})</span>
          {cart.length > 0 && (
            <span className="w-2 h-2 rounded-full bg-lime-950" />
          )}
        </button>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-5 min-h-0">
        {/* Product Catalog & Scanner (Left 7 Cols) */}
        <div className={`flex-1 flex-col rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-4 sm:p-5 shadow-xs overflow-hidden ${
          mobileActiveTab === 'catalog' ? 'flex' : 'hidden lg:flex'
        }`}>
        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row items-center gap-3 pb-4 border-b border-slate-200 shrink-0">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Cari nama barang / scan barcode / ketik SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-800 shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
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
        </div>

        {/* Product Cards Grid */}
        {allZeroStock && (
          <div className="mt-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                <PackageOpen className="w-4 h-4 text-amber-600" />
                Stok Fisik Seluruh Barang Masih 0 Unit
              </div>
              <p className="text-[11px] text-amber-700 mt-0.5">
                Karena data transaksi dummy baru saja dihapus bersih, barang belum bisa dimasukkan ke keranjang kasir sebelum ada stok fisik (Sesuai SOP Anti Minus-Stock).
              </p>
            </div>
            <button
              type="button"
              onClick={handleQuickReceiveDemoStock}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs shrink-0 cursor-pointer shadow-xs transition-all"
            >
              + Isi Stok Demo (25 Unit Tiap Produk)
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto pt-4 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 content-start">
          {filteredProducts.map((p) => {
            const isOutOfStock = p.current_stock <= 0;
            return (
              <div
                key={p.id}
                onClick={() => !isOutOfStock && handleAddToCart(p)}
                className={`p-3.5 rounded-xl border text-left flex flex-col justify-between transition-all select-none ${
                  isOutOfStock
                    ? 'border-slate-200 bg-slate-50/60 opacity-50 cursor-not-allowed'
                    : 'border-slate-200 bg-white hover:border-slate-900 card-hover cursor-pointer group active:scale-[0.98]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-medium text-slate-500">{p.sku}</span>
                    <span
                      className={`font-semibold px-2 py-0.5 rounded text-[10px] tabular-nums ${
                        p.current_stock <= p.min_stock_alert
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
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 tabular-nums">
                    Rp {p.selling_price.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[11px] text-slate-400">/{p.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

        {/* Cart & Checkout Panel (Right Panel) */}
        <div className={`w-full lg:w-96 flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shrink-0 justify-between shadow-xs ${
          mobileActiveTab === 'cart' ? 'flex' : 'hidden lg:flex'
        }`}>
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
              <Store className="w-4 h-4 text-slate-700" />
              Keranjang Kasir
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 tabular-nums">
              {cart.length} item
            </span>
          </div>

          {/* Cart items list */}
          <div className="h-64 overflow-y-auto py-2 space-y-2">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 text-xs">
                <Store className="w-9 h-9 text-slate-300 mb-2 stroke-[1.5]" />
                Keranjang belanja kosong. Klik produk di sebelah kiri untuk menambahkan.
              </div>
            ) : (
              cart.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 shadow-2xs"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {product.name}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      @ Rp {product.selling_price.toLocaleString('id-ID')}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(product.id, -1)}
                      className="p-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-semibold w-6 text-center text-slate-900 tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateQty(product.id, 1)}
                      className="p-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="text-right w-20">
                    <span className="text-xs font-bold text-slate-900 tabular-nums">
                      Rp {(product.selling_price * quantity).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Calculations & Checkout */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Subtotal:</span>
            <span className="font-medium text-slate-900 tabular-nums">
              Rp {cartTotal.toLocaleString('id-ID')}
            </span>
          </div>

          <div className="flex items-center justify-between text-sm font-semibold text-slate-900 pb-2 border-b border-slate-100">
            <span>Grand Total:</span>
            <span className="text-lg font-bold text-slate-900 tabular-nums">
              Rp {cartTotal.toLocaleString('id-ID')}
            </span>
          </div>

          {/* Payment Method toggle */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setPaymentMethod('CASH')}
              className={`p-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                paymentMethod === 'CASH'
                  ? 'bg-slate-900 border-slate-900 text-white font-semibold shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Banknote className="w-4 h-4" />
              Tunai (Kas Laci)
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('QRIS')}
              className={`p-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                paymentMethod === 'QRIS'
                  ? 'bg-slate-900 border-slate-900 text-white font-semibold shadow-xs'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              QRIS / Bank
            </button>
          </div>

          {paymentMethod === 'CASH' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-slate-600">
                Uang Diterima (Rp)
              </label>
              <input
                type="number"
                min="0"
                step="5000"
                value={cashTendered || ''}
                onChange={(e) => setCashTendered(Number(e.target.value))}
                placeholder="Jumlah uang tunai..."
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-medium tabular-nums text-right focus:outline-none focus:border-slate-800"
              />
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500">Kembalian:</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  Rp {changeAmount.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          )}

          {isOwnerReadOnly ? (
            <div className="w-full py-2.5 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-center text-xs font-medium">
              Mode Monitoring (Read-Only Owner): Checkout kasir hanya dapat dilakukan oleh role Kasir.
            </div>
          ) : (
            <button
              type="button"
              disabled={cart.length === 0 || (paymentMethod === 'CASH' && cashTendered < cartTotal)}
              onClick={handleCheckout}
              className="w-full py-2.5 rounded-xl font-semibold text-xs bg-slate-900 hover:bg-slate-800 active:bg-slate-950 disabled:opacity-40 text-white shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <span>Bayar &amp; Terbitkan Struk POS</span>
            </button>
          )}
        </div>
      </div>
      </div>

      {/* Thermal Receipt Preview Modal */}
      {completedSale && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-bold text-slate-900">
                Struk Thermal Pembayaran
              </span>
              <button
                onClick={() => setCompletedSale(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl font-mono text-[11px] text-slate-700 space-y-2">
              <div className="text-center border-b border-dashed border-slate-300 pb-2">
                <p className="font-bold text-slate-900 text-xs">SCS BANJARNEGARA</p>
                <p className="text-[10px] text-slate-500">Jl. Raya Banjarnegara, Jawa Tengah</p>
                <p className="text-[10px] text-slate-500">No: {completedSale.receipt_number}</p>
                <p className="text-[10px] text-slate-500">{new Date(completedSale.created_at).toLocaleString('id-ID')}</p>
                <p className="text-[10px] text-slate-500">Kasir: {completedSale.cashier_name}</p>
              </div>

              <div className="space-y-1 py-1 border-b border-dashed border-slate-300">
                {completedSale.items.map((i) => (
                  <div key={i.id} className="flex justify-between">
                    <span className="truncate pr-2">
                      {i.product_name} x{i.quantity}
                    </span>
                    <span>Rp {i.subtotal.toLocaleString('id-ID')}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-0.5 pt-1">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>TOTAL:</span>
                  <span>Rp {completedSale.grand_total.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>METODE:</span>
                  <span>{completedSale.payment_method}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>BAYAR:</span>
                  <span>Rp {completedSale.paid_amount.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>KEMBALI:</span>
                  <span>Rp {completedSale.change_amount.toLocaleString('id-ID')}</span>
                </div>
              </div>

              <div className="text-center pt-2 border-t border-dashed border-slate-300 text-[10px] text-slate-400">
                Auto-Journaled: Approved GL (Debit Kas/Bank, Credit Pendapatan &amp; HPP vs Persediaan)
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Struk Thermal
                </button>
                <button
                  type="button"
                  onClick={() => setIsA4InvoiceOpen(true)}
                  className="flex-1 py-2 rounded-xl bg-lime-500 hover:bg-lime-400 text-xs font-bold text-lime-950 flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Faktur PDF (A4)
                </button>
              </div>

              <button
                type="button"
                onClick={() => setCompletedSale(null)}
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white shadow-xs cursor-pointer"
              >
                Selesai (Tutup)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* A4 Invoice Print Modal from POS */}
      {isA4InvoiceOpen && completedSale && (
        <DocumentPrintModal
          type="INVOICE"
          sale={completedSale}
          onClose={() => setIsA4InvoiceOpen(false)}
        />
      )}
    </div>
  );
};
