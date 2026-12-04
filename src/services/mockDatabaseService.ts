import {
  User,
  Shift,
  ChartOfAccount,
  Product,
  StockMovement,
  PurchaseAndExpense,
  Sale,
  Attendance,
  JournalEntry,
  PayrollSlip,
  DeliveryOrder,
  DeliveryComplaint,
  KitchenOrder,
} from '../types/accounting';
import {
  calculateMovingAverageHPP,
  generatePurchaseJournals,
  generateSaleJournals,
  generateExpenseJournals,
  generateStockAdjustmentJournals,
  evaluateAttendanceStatus,
  COA_MAP,
} from './accountingEngine';

import { apiClient } from './apiClient';

const STORAGE_KEY_PREFIX = 'SIMAK_ENTERPRISE_DB_';

// Initial Official Master Data
const INITIAL_SHIFTS: Shift[] = [
  { id: 'shift-pagi', shift_name: 'Shift Pagi (08:00 - 16:00)', start_time: '08:00:00', end_time: '16:00:00', grace_period_minutes: 15 },
  { id: 'shift-siang', shift_name: 'Shift Siang (13:00 - 21:00)', start_time: '13:00:00', end_time: '21:00:00', grace_period_minutes: 15 },
];

// User master list - diambil dari tabel `users` di database MySQL (tidak ada user hardcoded di code)
const INITIAL_USERS: User[] = [];

const GUEST_PLACEHOLDER: User = {
  id: '',
  name: 'Belum Login',
  email: '',
  role: 'admin',
  pin_code: '',
  daily_wage: 0,
  late_penalty_hourly: 0,
  is_active: false,
};

const INITIAL_COA: ChartOfAccount[] = [
  { code: '1-101', name: 'Kas Laci Kasir', category: 'ASSET', normal_balance: 'DEBIT', description: 'Uang tunai kasir operasional' },
  { code: '1-102', name: 'Kas di Bank (BCA/Mandiri)', category: 'ASSET', normal_balance: 'DEBIT', description: 'Saldo rekening bank & QRIS' },
  { code: '1-103', name: 'Piutang Usaha', category: 'ASSET', normal_balance: 'DEBIT', description: 'Tagihan piutang pihak ketiga' },
  { code: '1-104', name: 'Persediaan Barang Dagang', category: 'ASSET', normal_balance: 'DEBIT', description: 'Nilai persediaan barang di gudang' },
  { code: '2-101', name: 'Utang Usaha / Supplier', category: 'LIABILITY', normal_balance: 'CREDIT', description: 'Kewajiban hutang pembelian kredit' },
  { code: '2-102', name: 'Beban Gaji Terutang', category: 'LIABILITY', normal_balance: 'CREDIT', description: 'Kewajiban upah karyawan terutang' },
  { code: '3-101', name: 'Modal Pemilik', category: 'EQUITY', normal_balance: 'CREDIT', description: 'Setoran modal usaha awal' },
  { code: '3-102', name: 'Laba Ditahan', category: 'EQUITY', normal_balance: 'CREDIT', description: 'Akumulasi laba periode lalu' },
  { code: '3-103', name: 'Prive (Penarikan Pemilik)', category: 'EQUITY', normal_balance: 'DEBIT', description: 'Penarikan dana kas/bank oleh pemilik untuk keperluan pribadi' },
  { code: '4-101', name: 'Pendapatan Penjualan', category: 'REVENUE', normal_balance: 'CREDIT', description: 'Pendapatan bruto penjualan kasir' },
  { code: '5-101', name: 'Beban Pokok Penjualan (HPP)', category: 'EXPENSE', normal_balance: 'DEBIT', description: 'HPP penjualan barang' },
  { code: '5-102', name: 'Beban Gaji & Upah Karyawan', category: 'EXPENSE', normal_balance: 'DEBIT', description: 'Biaya gaji dan upah' },
  { code: '5-103', name: 'Beban Operasional Toko', category: 'EXPENSE', normal_balance: 'DEBIT', description: 'Pengeluaran operasional kas kecil' },
  { code: '5-104', name: 'Beban Selisih Stok & Kerusakan', category: 'EXPENSE', normal_balance: 'DEBIT', description: 'Barang rusak / kedaluwarsa' },
];

// Product master list - kosong (tidak ada data dummy)
const INITIAL_PRODUCTS: Product[] = [];

const PURGE_FLAG_KEY = 'SIMAK_PURGE_TRANSACTIONS_20261202_V3';
try {
  if (typeof window !== 'undefined' && !localStorage.getItem(PURGE_FLAG_KEY)) {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(STORAGE_KEY_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    localStorage.setItem(PURGE_FLAG_KEY, '1');
  }
} catch {
  // Ignore storage errors
}

function getStored<T>(key: string, defaultVal: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (!raw) return defaultVal;
    return JSON.parse(raw);
  } catch {
    return defaultVal;
  }
}

function setStored<T>(key: string, val: T): void {
  try {
    localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(val));
  } catch (err) {
    console.error('LocalStorage write failed:', err);
  }
}

export const mockDatabaseService = {
  // Current active user
  getCurrentUser(): User {
    const users = this.getUsers();
    const defaultUser = users[0] || GUEST_PLACEHOLDER;
    const stored = getStored<User | null>('CURRENT_USER', null);
    if (stored && stored.id) {
      const matched = users.find((u) => u.id === stored.id);
      if (matched) {
        if (matched.name !== stored.name || matched.pin_code !== stored.pin_code || matched.role !== stored.role) {
          this.setCurrentUser(matched);
        }
        return matched;
      }
    }
    return defaultUser;
  },

  setCurrentUser(user: User): void {
    setStored('CURRENT_USER', user);
  },

  // USERS & ROLE MANAGEMENT (Admin Privilege)
  getUsers(): User[] {
    const stored = getStored<User[]>('USERS', INITIAL_USERS);
    const legacyPinMap: Record<string, { oldPin: string; newPin: string }> = {
      'usr-admin-1': { oldPin: '112233', newPin: '202511001AG' },
      'usr-admin-2': { oldPin: '445566', newPin: '202511002AP' },
      'usr-accountant-1': { oldPin: '654321', newPin: '202511003AK' },
      'usr-owner-1': { oldPin: '999888', newPin: '12345' },
    };
    const legacyNameMap: Record<string, { oldName: string; newName: string }> = {
      'usr-accountant-1': { oldName: 'Dewi Lestari, SE', newName: 'Karina' },
      'usr-owner-1': { oldName: 'Hendra Gunawan', newName: 'Denny Yulloh' },
    };
    let changed = false;
    const migrated = stored.map((u) => {
      let next = u;
      const pinRule = legacyPinMap[u.id];
      if (pinRule && next.pin_code === pinRule.oldPin) {
        changed = true;
        next = { ...next, pin_code: pinRule.newPin };
      }
      const nameRule = legacyNameMap[u.id];
      if (nameRule && next.name === nameRule.oldName) {
        changed = true;
        next = { ...next, name: nameRule.newName };
      }
      if (u.id === 'usr-admin-2' && next.role === 'admin') {
        changed = true;
        next = { ...next, role: 'distribusi' };
      }
      return next;
    });
    if (changed) {
      setStored('USERS', migrated);
    }
    return migrated;
  },

  addUser(newUser: Omit<User, 'id'>): User {
    const users = this.getUsers();
    const created: User = {
      ...newUser,
      id: `usr-${Date.now()}`,
    };
    users.push(created);
    setStored('USERS', users);

    fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(created),
    }).catch(() => { });

    return created;
  },

  updateUser(userId: string, data: Partial<User>): User | null {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    users[idx] = { ...users[idx], ...data };
    setStored('USERS', users);

    const cur = this.getCurrentUser();
    if (cur.id === userId) {
      this.setCurrentUser(users[idx]);
    }

    fetch(`/api/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(users[idx]),
    }).catch(() => { });

    return users[idx];
  },

  deleteUser(userId: string): { success: boolean; message: string } {
    const users = this.getUsers();
    const target = users.find((u) => u.id === userId);
    if (!target) return { success: false, message: 'Pengguna tidak ditemukan.' };
    if (target.role === 'owner') return { success: false, message: 'Akun Pemilik (Owner) tidak dapat dihapus.' };

    const filtered = users.filter((u) => u.id !== userId);
    setStored('USERS', filtered);

    fetch(`/api/users/${userId}`, {
      method: 'DELETE',
    }).catch(() => { });

    return { success: true, message: `Akun ${target.name} berhasil dihapus.` };
  },

  updateUserPin(userId: string, currentPin: string, newPin: string): { success: boolean; message: string } {
    const users = this.getUsers();
    const user = users.find((u) => u.id === userId);
    if (!user) {
      return { success: false, message: 'Pengguna tidak ditemukan.' };
    }
    if (user.pin_code !== currentPin) {
      return { success: false, message: 'PIN lama Anda tidak cocok!' };
    }
    if (newPin.trim().length < 4 || newPin.trim().length > 32) {
      return { success: false, message: 'PIN baru harus 4–32 karakter!' };
    }

    user.pin_code = newPin;
    setStored('USERS', users);

    // Update active currentUser if it's the same user
    const cur = this.getCurrentUser();
    if (cur.id === userId) {
      cur.pin_code = newPin;
      this.setCurrentUser(cur);
    }

    // Try async push to backend if available
    fetch(`/api/users/${userId}/pin`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ current_pin: currentPin, new_pin: newPin }),
    }).catch(() => { });

    return { success: true, message: 'PIN keamanan berhasil diperbarui!' };
  },

  // SHIFTS
  getShifts(): Shift[] {
    return getStored<Shift[]>('SHIFTS', INITIAL_SHIFTS);
  },

  // COA
  getCOA(): ChartOfAccount[] {
    return getStored<ChartOfAccount[]>('COA', INITIAL_COA);
  },

  // PRODUCTS
  getProducts(): Product[] {
    return getStored<Product[]>('PRODUCTS', INITIAL_PRODUCTS);
  },

  getProductById(id: string): Product | undefined {
    return this.getProducts().find((p) => p.id === id);
  },

  saveProduct(product: Product): void {
    const products = this.getProducts();
    const idx = products.findIndex((p) => p.id === product.id);
    const isNew = idx < 0;
    if (idx >= 0) {
      products[idx] = product;
    } else {
      products.push(product);
    }
    setStored('PRODUCTS', products);

    // Sync with backend API
    if (isNew) {
      fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
      }).catch(() => { });
    } else {
      fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product),
      }).catch(() => { });
    }
  },

  deleteProduct(productId: string): { success: boolean; message: string } {
    const products = this.getProducts();
    const filtered = products.filter((p) => p.id !== productId);
    if (filtered.length === products.length) {
      return { success: false, message: 'Produk tidak ditemukan.' };
    }
    setStored('PRODUCTS', filtered);

    fetch(`/api/products/${productId}`, {
      method: 'DELETE',
    }).catch(() => { });

    return { success: true, message: 'Produk berhasil dihapus.' };
  },

  // STOCK MOVEMENTS (Bersih / Kosong di awal, terisi saat ada transaksi nyata)
  getStockMovements(): StockMovement[] {
    return getStored<StockMovement[]>('STOCK_MOVEMENTS', []);
  },

  addStockMovement(sm: StockMovement): void {
    const movements = this.getStockMovements();
    movements.unshift(sm);
    setStored('STOCK_MOVEMENTS', movements);
  },

  // PURCHASES AND EXPENSES (Bersih / Kosong di awal)
  getPurchasesAndExpenses(): PurchaseAndExpense[] {
    return getStored<PurchaseAndExpense[]>('PURCHASES_EXPENSES', []);
  },

  createPurchase(purchase: Omit<PurchaseAndExpense, 'id' | 'created_at' | 'status'>): PurchaseAndExpense {
    const list = this.getPurchasesAndExpenses();
    const id = `tx-pur-${Date.now()}`;
    const newRecord: PurchaseAndExpense = {
      ...purchase,
      id,
      status: 'PENDING',
      created_at: new Date().toISOString(),
    };

    // 1. Immediately increase product current_stock and recalculate moving average HPP
    const products = this.getProducts();
    if (purchase.items && purchase.items.length > 0) {
      for (const item of purchase.items) {
        const prod = products.find((p) => p.id === item.product_id);
        if (prod) {
          const newHpp = calculateMovingAverageHPP(prod.current_stock, prod.cost_price, item.quantity, item.unit_cost);
          prod.cost_price = newHpp;
          prod.current_stock += item.quantity;

          this.addStockMovement({
            id: `sm-${Date.now()}-${item.product_id}`,
            product_id: item.product_id,
            product_name: prod.name,
            movement_type: 'IN_PURCHASE',
            quantity: item.quantity,
            cost_at_time: item.unit_cost,
            reference_id: purchase.invoice_number,
            reason: `Penerimaan Pembelian ${purchase.invoice_number} (${purchase.supplier_name})`,
            performed_by: purchase.creator_name || 'Admin',
            created_at: new Date().toISOString(),
          });
        }
      }
      setStored('PRODUCTS', products);
    }

    // 2. Generate PENDING General Ledger Double-Entry
    const journals = generatePurchaseJournals({
      transactionId: id,
      invoiceNumber: purchase.invoice_number,
      totalAmount: purchase.total_amount,
      paymentMethod: purchase.payment_method,
      status: 'PENDING',
      userId: purchase.created_by,
      supplierName: purchase.supplier_name,
    });
    this.addJournals(journals);

    list.unshift(newRecord);
    setStored('PURCHASES_EXPENSES', list);

    fetch('/api/purchases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRecord),
    }).catch(() => { });

    return newRecord;
  },

  createExpense(
    expense: Omit<PurchaseAndExpense, 'id' | 'created_at' | 'status'> & { autoApprove?: boolean }
  ): PurchaseAndExpense {
    const list = this.getPurchasesAndExpenses();
    const id = `tx-exp-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const isAutoApproved = Boolean(expense.autoApprove);
    const finalStatus: PurchaseAndExpense['status'] = isAutoApproved ? 'APPROVED' : 'PENDING';
    const { autoApprove: _ignored, ...expenseFields } = expense;

    const newRecord: PurchaseAndExpense = {
      ...expenseFields,
      id,
      status: finalStatus,
      approved_by: isAutoApproved ? expense.created_by : undefined,
      approved_at: isAutoApproved ? nowIso : undefined,
      created_at: nowIso,
    };

    // Auto-journal (APPROVED langsung jika diinput Akuntan/Owner, atau PENDING jika operasional)
    const journals = generateExpenseJournals({
      transactionId: id,
      invoiceNumber: expense.invoice_number,
      category: expense.expense_category || 'Operasional',
      totalAmount: expense.total_amount,
      paymentMethod: expense.payment_method,
      status: finalStatus,
      userId: expense.created_by,
      notes: expense.notes,
    });
    this.addJournals(journals);

    list.unshift(newRecord);
    setStored('PURCHASES_EXPENSES', list);

    fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRecord),
    }).catch(() => { });

    return newRecord;
  },

  // Stock Adjustment for Damaged/Expired Goods
  createStockAdjustment(params: {
    productId: string;
    quantity: number;
    reason: string;
    user: User;
  }): void {
    const products = this.getProducts();
    const product = products.find((p) => p.id === params.productId);
    if (!product) throw new Error('Produk tidak ditemukan');

    const lossValuation = params.quantity * product.cost_price;
    product.current_stock = Math.max(0, product.current_stock - params.quantity);
    setStored('PRODUCTS', products);

    const refNumber = `ADJ-DMG-${Date.now().toString().slice(-6)}`;
    const adjId = `adj-${Date.now()}`;

    // Log stock movement
    this.addStockMovement({
      id: `sm-${adjId}`,
      product_id: product.id,
      product_name: product.name,
      movement_type: 'OUT_DAMAGED',
      quantity: -params.quantity,
      cost_at_time: product.cost_price,
      reference_id: refNumber,
      reason: params.reason,
      performed_by: params.user.name,
      created_at: new Date().toISOString(),
    });

    // Generate Double Entry: Debit 5-104 Beban Selisih Stok, Credit 1-104 Persediaan
    const journals = generateStockAdjustmentJournals({
      adjustmentId: adjId,
      refNumber,
      totalLossValuation: lossValuation,
      productName: product.name,
      userId: params.user.id,
      reason: params.reason,
    });
    this.addJournals(journals);

    fetch('/api/stock-adjustments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: product.id,
        productName: product.name,
        quantity: params.quantity,
        costPrice: product.cost_price,
        reason: params.reason,
        userId: params.user.id,
        userName: params.user.name,
      }),
    }).catch(() => { });
  },

  // Approve Transaction in Accountant Queue
  approveTransaction(transactionId: string, approver: User): void {
    const list = this.getPurchasesAndExpenses();
    const tx = list.find((t) => t.id === transactionId);
    if (!tx) return;

    tx.status = 'APPROVED';
    tx.approved_by = approver.id;
    tx.approved_at = new Date().toISOString();
    setStored('PURCHASES_EXPENSES', list);

    // Update journal entries to APPROVED
    const journals = this.getJournals();
    for (const j of journals) {
      if (j.source_document_id === transactionId) {
        j.status = 'APPROVED';
      }
    }
    setStored('JOURNALS', journals);

    fetch(`/api/transactions/${transactionId}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approverId: approver.id }),
    }).catch(() => { });
  },

  // Reject Transaction with rollback if Purchase
  rejectTransaction(transactionId: string, approver: User, reason: string): void {
    const list = this.getPurchasesAndExpenses();
    const tx = list.find((t) => t.id === transactionId);
    if (!tx) return;

    tx.status = 'REJECTED';
    tx.approved_by = approver.id;
    tx.approved_at = new Date().toISOString();
    tx.rejected_reason = reason;
    setStored('PURCHASES_EXPENSES', list);

    // If purchase, automatically roll back stock
    if (tx.transaction_type === 'PURCHASE' && tx.items) {
      const products = this.getProducts();
      for (const item of tx.items) {
        const prod = products.find((p) => p.id === item.product_id);
        if (prod) {
          prod.current_stock = Math.max(0, prod.current_stock - item.quantity);
          this.addStockMovement({
            id: `sm-rollback-${Date.now()}-${item.product_id}`,
            product_id: item.product_id,
            product_name: prod.name,
            movement_type: 'ADJUSTMENT',
            quantity: -item.quantity,
            cost_at_time: item.unit_cost,
            reference_id: tx.invoice_number,
            reason: `ROLLBACK PEMBELIAN REJECTED: ${reason}`,
            performed_by: approver.name,
            created_at: new Date().toISOString(),
          });
        }
      }
      setStored('PRODUCTS', products);
    }

    // Set Journals to REJECTED
    const journals = this.getJournals();
    for (const j of journals) {
      if (j.source_document_id === transactionId) {
        j.status = 'REJECTED';
      }
    }
    setStored('JOURNALS', journals);

    fetch(`/api/transactions/${transactionId}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approverId: approver.id, approverName: approver.name, reason }),
    }).catch(() => { });
  },

  // Pay Supplier Debt (Idempotent: cannot pay twice)
  paySupplierDebt(purchaseId: string, paymentAmount: number, user: User): boolean {
    const list = this.getPurchasesAndExpenses();
    const tx = list.find((t) => t.id === purchaseId);
    if (!tx) return false;

    const alreadyJournaled = this.getJournals().some((j) => j.id === `gl-pay-${purchaseId}-dr`);
    if (tx.is_paid || alreadyJournaled) {
      if (!tx.is_paid) {
        tx.is_paid = true;
        setStored('PURCHASES_EXPENSES', list);
      }
      return false;
    }

    const payRef = `PAY-DEBT-${Date.now().toString().slice(-6)}`;
    const date = new Date().toISOString();

    tx.is_paid = true;
    tx.paid_at = date;
    setStored('PURCHASES_EXPENSES', list);

    // Journal: Debit 2-101 Utang Supplier, Credit 1-102 Bank
    const journals: JournalEntry[] = [
      {
        id: `gl-pay-${purchaseId}-dr`,
        transaction_number: payRef,
        transaction_date: date,
        source_document_type: 'PURCHASE',
        source_document_id: purchaseId,
        account_code: '2-101',
        account_name: COA_MAP['2-101'],
        debit: paymentAmount,
        credit: 0,
        description: `Pelunasan Utang Pemasok Faktur #${tx.invoice_number} (${tx.supplier_name})`,
        status: 'APPROVED',
        created_by: user.id,
      },
      {
        id: `gl-pay-${purchaseId}-cr`,
        transaction_number: payRef,
        transaction_date: date,
        source_document_type: 'PURCHASE',
        source_document_id: purchaseId,
        account_code: '1-102',
        account_name: COA_MAP['1-102'],
        debit: 0,
        credit: paymentAmount,
        description: `Transfer Bank Pelunasan Utang #${tx.invoice_number}`,
        status: 'APPROVED',
        created_by: user.id,
      },
    ];
    this.addJournals(journals);

    fetch(`/api/purchases/${purchaseId}/pay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentAmount,
        userId: user.id,
        invoiceNumber: tx.invoice_number,
        supplierName: tx.supplier_name,
      }),
    }).catch(() => { });

    return true;
  },

  // Settle Customer Receivable (Piutang Dapur MBG 1-103)
  settleCustomerReceivable(saleId: string, paymentMethod: 'CASH' | 'BANK', user: User): Sale | null {
    const sales = this.getSales();
    const idx = sales.findIndex((s) => s.id === saleId);
    if (idx === -1) return null;

    const sale = sales[idx];
    if (sale.payment_status === 'PAID') return sale;

    const updated: Sale = {
      ...sale,
      payment_status: 'PAID',
      paid_amount: sale.grand_total,
      change_amount: 0,
    };
    sales[idx] = updated;
    setStored('SALES', sales);

    fetch(`/api/sales/${saleId}/settle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentMethod, userId: user.id }),
    }).catch(() => { });

    const payRef = `RCV-${Date.now().toString().slice(-6)}`;
    const date = new Date().toISOString();
    const cashAccount = paymentMethod === 'CASH' ? '1-101' : '1-102';

    this.addJournals([
      {
        id: `gl-rcv-${saleId}-dr`,
        transaction_number: payRef,
        transaction_date: date,
        source_document_type: 'SALE',
        source_document_id: saleId,
        account_code: cashAccount,
        account_name: COA_MAP[cashAccount],
        debit: sale.grand_total,
        credit: 0,
        description: `Pelunasan Piutang ${sale.customer_name || 'Dapur MBG'} (#${sale.receipt_number})`,
        status: 'APPROVED',
        created_by: user.id,
      },
      {
        id: `gl-rcv-${saleId}-cr`,
        transaction_number: payRef,
        transaction_date: date,
        source_document_type: 'SALE',
        source_document_id: saleId,
        account_code: '1-103',
        account_name: COA_MAP['1-103'],
        debit: 0,
        credit: sale.grand_total,
        description: `Penurunan Piutang Usaha Faktur #${sale.receipt_number}`,
        status: 'APPROVED',
        created_by: user.id,
      },
    ]);

    return updated;
  },

  resolveDeliveryComplaint(
    doNumber: string,
    complaintId: string,
    lossAmount: number,
    resolutionNote: string,
    user: User
  ): DeliveryOrder | null {
    const dos = this.getDeliveryOrders();
    const doIdx = dos.findIndex((d) => d.do_number === doNumber);
    if (doIdx === -1) return null;

    const complaints = dos[doIdx].complaints || [];
    const cIdx = complaints.findIndex((c) => c.id === complaintId);
    if (cIdx === -1) return null;

    complaints[cIdx] = {
      ...complaints[cIdx],
      status: 'RESOLVED',
      loss_amount: Number(lossAmount) || 0,
      resolution_note: resolutionNote,
      resolved_by: user.name,
      resolved_at: new Date().toISOString(),
    };
    dos[doIdx] = { ...dos[doIdx], complaints };
    setStored('DELIVERY_ORDERS', dos);

    fetch(`/api/delivery-complaints/${complaintId}/resolve`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(complaints[cIdx]),
    }).catch(() => { });

    if (lossAmount > 0) {
      const ref = `CMP-${Date.now().toString().slice(-6)}`;
      const date = new Date().toISOString();
      this.addJournals([
        {
          id: `gl-cmp-${complaintId}-dr`,
          transaction_number: ref,
          transaction_date: date,
          source_document_type: 'ADJUSTMENT',
          source_document_id: complaintId,
          account_code: '5-104',
          account_name: COA_MAP['5-104'],
          debit: lossAmount,
          credit: 0,
          description: `Beban Kerusakan/Selisih Keluhan ${doNumber} (${complaints[cIdx].item_name})`,
          status: 'APPROVED',
          created_by: user.id,
        },
        {
          id: `gl-cmp-${complaintId}-cr`,
          transaction_number: ref,
          transaction_date: date,
          source_document_type: 'ADJUSTMENT',
          source_document_id: complaintId,
          account_code: '1-104',
          account_name: COA_MAP['1-104'],
          debit: 0,
          credit: lossAmount,
          description: `Penyesuaian Persediaan Keluhan ${doNumber}`,
          status: 'APPROVED',
          created_by: user.id,
        },
      ]);
    }

    return dos[doIdx];
  },

  // SALES (Bersih / Kosong di awal)
  getSales(): Sale[] {
    return getStored<Sale[]>('SALES', []);
  },

  createSale(params: {
    items: { product: Product; quantity: number; customUnitPrice?: number }[];
    paymentMethod: 'CASH' | 'QRIS' | 'CREDIT';
    paidAmount: number;
    user: User;
    customerName?: string;
    customerPhone?: string;
    customerAddress?: string;
    dueDate?: string;
    notes?: string;
  }): Sale {
    const subtotal = params.items.reduce(
      (acc, curr) => acc + (curr.customUnitPrice ?? curr.product.selling_price) * curr.quantity,
      0
    );
    const totalCogs = params.items.reduce((acc, curr) => acc + curr.product.cost_price * curr.quantity, 0);
    const grandTotal = subtotal;
    const change = Math.max(0, params.paidAmount - grandTotal);
    const receiptNumber = `TRX-${Date.now().toString().slice(-8)}`;
    const saleId = `sale-${Date.now()}`;

    // Deduct stock and record stock movements
    const products = this.getProducts();
    for (const item of params.items) {
      const prod = products.find((p) => p.id === item.product.id);
      if (prod) {
        prod.current_stock = Math.max(0, prod.current_stock - item.quantity);
        this.addStockMovement({
          id: `sm-sale-${Date.now()}-${prod.id}`,
          product_id: prod.id,
          product_name: prod.name,
          movement_type: 'OUT_SALE',
          quantity: -item.quantity,
          cost_at_time: prod.cost_price,
          reference_id: receiptNumber,
          reason: `Penjualan Kasir POS #${receiptNumber}`,
          performed_by: params.user.name,
          created_at: new Date().toISOString(),
        });
      }
    }
    setStored('PRODUCTS', products);

    const saleRecord: Sale = {
      id: saleId,
      receipt_number: receiptNumber,
      payment_method: params.paymentMethod,
      payment_status: params.paymentMethod === 'CREDIT' ? 'UNPAID' : 'PAID',
      due_date: (params as any).dueDate || (params.paymentMethod === 'CREDIT' ? '2026-12-15' : undefined),
      customer_name: (params as any).customerName || 'Pelanggan Umum',
      customer_phone: (params as any).customerPhone || '-',
      customer_address: (params as any).customerAddress || 'Banjarnegara',
      subtotal_amount: subtotal,
      discount_amount: 0,
      grand_total: grandTotal,
      paid_amount: params.paidAmount,
      change_amount: change,
      total_cogs: totalCogs,
      items: params.items.map((i) => {
        const unitPrice = i.customUnitPrice ?? i.product.selling_price;
        return {
          id: `si-${Date.now()}-${i.product.id}`,
          product_id: i.product.id,
          product_name: i.product.name,
          quantity: i.quantity,
          unit_price: unitPrice,
          unit_cogs: i.product.cost_price,
          subtotal: unitPrice * i.quantity,
        };
      }),
      cashier_id: params.user.id,
      cashier_name: params.user.name,
      notes: (params as any).notes,
      created_at: new Date().toISOString(),
    };

    const sales = this.getSales();
    sales.unshift(saleRecord);
    setStored('SALES', sales);

    fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: saleId,
        receiptNumber,
        items: params.items,
        paymentMethod: params.paymentMethod,
        paidAmount: params.paidAmount,
        user: params.user,
        customerName: saleRecord.customer_name,
        customerPhone: saleRecord.customer_phone,
        customerAddress: saleRecord.customer_address,
        dueDate: saleRecord.due_date,
        notes: saleRecord.notes,
      }),
    }).catch(() => { });

    // Auto-journal POS sale (APPROVED instantly)
    const journals = generateSaleJournals({
      saleId,
      receiptNumber,
      grandTotal,
      totalCogs,
      paymentMethod: params.paymentMethod,
      userId: params.user.id,
    });
    this.addJournals(journals);

    return saleRecord;
  },

  updateSalePaymentStatus(saleId: string, status: 'PAID' | 'UNPAID'): void {
    const sales = this.getSales();
    const s = sales.find((x) => x.id === saleId);
    if (s) {
      if (status === 'PAID') {
        this.settleCustomerReceivable(saleId, 'BANK', this.getCurrentUser());
        return;
      }
      s.payment_status = 'UNPAID';
      s.paid_amount = 0;
      setStored('SALES', sales);

      // Hapus jurnal pelunasan jika dibatalkan
      const journals = this.getJournals().filter(
        (j) => j.id !== `gl-rcv-${saleId}-dr` && j.id !== `gl-rcv-${saleId}-cr`
      );
      setStored('JOURNALS', journals);

      fetch(`/api/sales/${saleId}/unpay`, {
        method: 'POST',
      }).catch(() => { });
    }
  },

  updateSaleLock(saleId: string, isLocked: boolean): void {
    const sales = this.getSales();
    const s = sales.find((x) => x.id === saleId);
    if (s) {
      s.is_invoice_locked = isLocked;
      s.receipt_note_entered = !isLocked;
      setStored('SALES', sales);
      fetch(`/api/sales/${saleId}/lock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_invoice_locked: isLocked }),
      }).catch(() => { });
    }
  },

  updateSaleDetails(
    saleId: string,
    payload: {
      items: Sale['items'];
      subtotal_amount: number;
      grand_total: number;
      total_cogs: number;
      customer_name?: string;
      customer_phone?: string;
      customer_address?: string;
      due_date?: string;
      notes?: string;
    }
  ): Sale | null {
    const sales = this.getSales();
    const idx = sales.findIndex((x) => x.id === saleId);
    if (idx === -1) return null;
    sales[idx] = {
      ...sales[idx],
      ...payload,
    };
    setStored('SALES', sales);
    fetch(`/api/sales/${saleId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => { });
    return sales[idx];
  },

  // DELIVERY ORDERS (Surat Jalan Pengiriman)
  getDeliveryOrders(): DeliveryOrder[] {
    return getStored<DeliveryOrder[]>('DELIVERY_ORDERS', []);
  },

  createDeliveryOrder(params: {
    saleId?: string;
    saleReceiptNumber?: string;
    customerName: string;
    customerPhone?: string;
    shippingAddress: string;
    driverName?: string;
    vehicleNumber?: string;
    deliveryDate: string;
    items: {
      product_id: string;
      product_name: string;
      quantity: number;
      unit: string;
      notes?: string;
    }[];
    notes?: string;
    isStandalone?: boolean;
  }): DeliveryOrder {
    const doNumber = `SJ-SCS-${Date.now().toString().slice(-6)}`;
    const newDO: DeliveryOrder = {
      id: `do-${Date.now()}`,
      do_number: doNumber,
      sale_id: params.saleId || `PENDING-NOTA-${Date.now().toString().slice(-4)}`,
      sale_receipt_number: params.saleReceiptNumber || 'SJ-AWAL (Belum Ada Nota)',
      customer_name: params.customerName,
      customer_phone: params.customerPhone,
      shipping_address: params.shippingAddress,
      driver_name: params.driverName || 'Sopir SCS / Ekspedisi',
      vehicle_number: params.vehicleNumber || 'R-XXXX-XX',
      delivery_date: params.deliveryDate,
      status: 'SHIPPED',
      is_standalone: params.isStandalone ?? (!params.saleId),
      revision_count: 0,
      items: params.items,
      notes: params.notes,
      created_at: new Date().toISOString(),
    };

    const dos = this.getDeliveryOrders();
    dos.unshift(newDO);
    setStored('DELIVERY_ORDERS', dos);
    fetch('/api/delivery-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newDO),
    }).catch(() => { });
    return newDO;
  },

  updateDeliveryOrder(doNumber: string, updateData: {
    customerName?: string;
    customerPhone?: string;
    shippingAddress?: string;
    driverName?: string;
    vehicleNumber?: string;
    deliveryDate?: string;
    status?: 'PENDING' | 'SHIPPED' | 'DELIVERED';
    notes?: string;
    returnNotes?: string;
    items?: {
      product_id: string;
      product_name: string;
      quantity: number;
      unit: string;
      notes?: string;
    }[];
  }): DeliveryOrder | null {
    const dos = this.getDeliveryOrders();
    const index = dos.findIndex(
      (x) => x.do_number.trim().toLowerCase() === doNumber.trim().toLowerCase()
    );
    if (index === -1) return null;

    const existing = dos[index];
    const updated: DeliveryOrder = {
      ...existing,
      customer_name: updateData.customerName ?? existing.customer_name,
      customer_phone: updateData.customerPhone ?? existing.customer_phone,
      shipping_address: updateData.shippingAddress ?? existing.shipping_address,
      driver_name: updateData.driverName ?? existing.driver_name,
      vehicle_number: updateData.vehicleNumber ?? existing.vehicle_number,
      delivery_date: updateData.deliveryDate ?? existing.delivery_date,
      status: updateData.status ?? existing.status,
      notes: updateData.notes ?? existing.notes,
      return_notes: updateData.returnNotes ?? existing.return_notes,
      items: updateData.items ?? existing.items,
      revision_count: (existing.revision_count || 0) + 1,
      revised_at: new Date().toISOString(),
    };

    dos[index] = updated;
    setStored('DELIVERY_ORDERS', dos);
    fetch('/api/delivery-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    }).catch(() => { });
    return updated;
  },

  updateDeliveryOrderStatus(doId: string, status: 'PENDING' | 'SHIPPED' | 'DELIVERED'): void {
    const dos = this.getDeliveryOrders();
    const d = dos.find((x) => x.id === doId);
    if (d) {
      d.status = status;
      setStored('DELIVERY_ORDERS', dos);
      fetch('/api/delivery-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(d),
      }).catch(() => { });
    }
  },

  markDeliveryOrderDelivered(doNumber: string, photoUrl: string, deliveredBy: string): DeliveryOrder | null {
    const dos = this.getDeliveryOrders();
    const index = dos.findIndex(
      (x) => x.do_number.trim().toLowerCase() === doNumber.trim().toLowerCase()
    );
    if (index === -1) return null;

    dos[index] = {
      ...dos[index],
      status: 'DELIVERED',
      delivery_photo_url: photoUrl,
      delivered_at: new Date().toISOString(),
      delivered_by: deliveredBy,
    };
    setStored('DELIVERY_ORDERS', dos);
    fetch(`/api/delivery-orders/${encodeURIComponent(doNumber)}/deliver`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ photoUrl, deliveredBy }),
    }).catch(() => { });
    return dos[index];
  },

  addDeliveryComplaint(
    doNumber: string,
    complaint: Omit<DeliveryComplaint, 'id' | 'do_number' | 'reported_at' | 'status'>
  ): DeliveryOrder | null {
    const dos = this.getDeliveryOrders();
    const index = dos.findIndex(
      (x) => x.do_number.trim().toLowerCase() === doNumber.trim().toLowerCase()
    );
    if (index === -1) return null;

    const newComplaint: DeliveryComplaint = {
      ...complaint,
      id: `cmp-${Date.now()}`,
      do_number: dos[index].do_number,
      reported_at: new Date().toISOString(),
      status: 'OPEN',
    };

    const existingComplaints = dos[index].complaints || [];
    dos[index] = {
      ...dos[index],
      complaints: [newComplaint, ...existingComplaints],
    };
    setStored('DELIVERY_ORDERS', dos);
    fetch(`/api/delivery-orders/${encodeURIComponent(doNumber)}/complaints`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newComplaint),
    }).catch(() => { });
    return dos[index];
  },

  // KITCHEN ORDERS (Pesanan Mingguan Dapur MBG)
  getKitchenOrders(): KitchenOrder[] {
    return getStored<KitchenOrder[]>('KITCHEN_ORDERS', []);
  },

  createKitchenOrder(params: {
    kitchenName: string;
    kitchenPhone?: string;
    kitchenAddress: string;
    weekLabel: string;
    deliveryTargetDate: string;
    items: KitchenOrder['items'];
    notes?: string;
    createdBy: string;
  }): KitchenOrder {
    const orders = this.getKitchenOrders();
    const totalEstimatedCost = params.items.reduce(
      (sum, it) => sum + (it.estimated_cost || 0) * (it.quantity || 0),
      0
    );
    const totalSellingAmount = params.items.reduce(
      (sum, it) => sum + (it.selling_price || 0) * (it.quantity || 0),
      0
    );

    const newOrder: KitchenOrder = {
      id: `ko-${Date.now()}`,
      order_number: `PO-MBG-${Date.now().toString().slice(-6)}`,
      kitchen_name: params.kitchenName,
      kitchen_phone: params.kitchenPhone || '-',
      kitchen_address: params.kitchenAddress,
      week_label: params.weekLabel,
      delivery_target_date: params.deliveryTargetDate,
      items: params.items,
      total_estimated_cost: totalEstimatedCost,
      total_selling_amount: totalSellingAmount,
      status: 'REQUESTED',
      notes: params.notes,
      created_by: params.createdBy,
      created_at: new Date().toISOString(),
    };

    orders.unshift(newOrder);
    setStored('KITCHEN_ORDERS', orders);
    fetch('/api/kitchen-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newOrder),
    }).catch(() => { });
    return newOrder;
  },

  updateKitchenOrder(orderId: string, patch: Partial<KitchenOrder>): KitchenOrder | null {
    const orders = this.getKitchenOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return null;
    orders[idx] = { ...orders[idx], ...patch };
    setStored('KITCHEN_ORDERS', orders);
    fetch('/api/kitchen-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orders[idx]),
    }).catch(() => { });
    return orders[idx];
  },

  // ATTENDANCES (Bersih / Kosong di awal)
  getPayrollDisbursementDay(): number {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PREFIX + 'PAYROLL_DISBURSEMENT_DAY');
      const day = Number(raw);
      return day >= 1 && day <= 31 ? day : 25;
    } catch {
      return 25;
    }
  },

  setPayrollDisbursementDay(day: number): void {
    const safeDay = Math.min(31, Math.max(1, Math.round(day) || 25));
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + 'PAYROLL_DISBURSEMENT_DAY', String(safeDay));
    } catch {
      // Ignore
    }
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'payroll_disbursement_day', value: safeDay }),
    }).catch(() => { });
  },

  getAttendances(): Attendance[] {
    return getStored<Attendance[]>('ATTENDANCES', []);
  },

  recordAttendanceClockIn(params: {
    user: User;
    shift: Shift;
    photoUrl: string;
  }): Attendance {
    const attendances = this.getAttendances();
    const today = new Date().toISOString().split('T')[0];
    const timeNow = new Date().toTimeString().split(' ')[0];

    const evaluation = evaluateAttendanceStatus(timeNow, params.shift, params.user.daily_wage, params.user.late_penalty_hourly);

    const record: Attendance = {
      id: `att-${Date.now()}`,
      user_id: params.user.id,
      user_name: params.user.name,
      shift_id: params.shift.id,
      shift_name: params.shift.shift_name,
      date: today,
      clock_in_time: timeNow,
      status: evaluation.status,
      late_minutes: evaluation.lateMinutes,
      calculated_wage: evaluation.calculatedWage,
      photo_in_url: params.photoUrl,
      is_paid: false,
      created_at: new Date().toISOString(),
    };

    attendances.unshift(record);
    setStored('ATTENDANCES', attendances);
    fetch('/api/attendances/clock-in', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: record.id,
        user: params.user,
        shift: params.shift,
        photoUrl: params.photoUrl,
        status: evaluation.status,
        lateMinutes: evaluation.lateMinutes,
        calculatedWage: evaluation.calculatedWage,
      }),
    }).catch(() => { });
    return record;
  },

  recordAttendanceClockOut(attendanceId: string, photoOutUrl: string): void {
    const attendances = this.getAttendances();
    const item = attendances.find((a) => a.id === attendanceId);
    if (item) {
      item.clock_out_time = new Date().toTimeString().split(' ')[0];
      item.photo_out_url = photoOutUrl;
      setStored('ATTENDANCES', attendances);
      fetch('/api/attendances/clock-out', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attendanceId, photoOutUrl }),
      }).catch(() => { });
    }
  },

  // PAYROLL (Bersih / Kosong di awal)
  getPayrollSlips(): PayrollSlip[] {
    return getStored<PayrollSlip[]>('PAYROLL_SLIPS', []);
  },

  submitPayrollForApproval(
    currentPeriod: string,
    options?: { targetUserId?: string; monthKey?: string }
  ): { count: number; totalEstimated: number } {
    const attendances = this.getAttendances();
    const payrollSlips: PayrollSlip[] = this.getPayrollSlips();

    // Kumpulkan attendance_id yang sudah masuk slip PENDING_OWNER / APPROVED_OWNER
    const lockedAttendanceIds = new Set<string>();
    for (const s of payrollSlips) {
      if (s.approval_status !== 'RETURNED_TO_ACCOUNTANT') {
        for (const aid of s.attendance_ids || []) {
          lockedAttendanceIds.add(aid);
        }
      }
    }

    const eligible = attendances.filter((a) => {
      if (a.is_paid || lockedAttendanceIds.has(a.id)) return false;
      if (options?.targetUserId && a.user_id !== options.targetUserId) return false;
      if (options?.monthKey && !String(a.date || '').startsWith(options.monthKey)) return false;
      return true;
    });
    if (eligible.length === 0) return { count: 0, totalEstimated: 0 };

    const users = this.getUsers();
    const byUser: Record<string, Attendance[]> = {};
    for (const att of eligible) {
      if (!byUser[att.user_id]) byUser[att.user_id] = [];
      byUser[att.user_id].push(att);
    }

    const nowIso = new Date().toISOString();
    let totalEstimated = 0;
    const submittedSlips: PayrollSlip[] = [];

    for (const [userId, attList] of Object.entries(byUser)) {
      const user = users.find((u) => u.id === userId);
      if (!user) continue;

      const baseWages = attList.length * user.daily_wage;
      const netPayout = attList.reduce((acc, curr) => acc + curr.calculated_wage, 0);
      const deductions = Math.max(0, baseWages - netPayout);
      const lateDays = attList.filter((a) => a.status === 'LATE').length;
      const lateMinutes = attList.reduce((acc, curr) => acc + curr.late_minutes, 0);

      // Jika sebelumnya ada slip RETURNED_TO_ACCOUNTANT untuk user & periode ini, perbarui
      const returnedIdx = payrollSlips.findIndex(
        (s) =>
          s.user_id === user.id &&
          s.period === currentPeriod &&
          s.approval_status === 'RETURNED_TO_ACCOUNTANT'
      );

      if (returnedIdx !== -1) {
        const updatedSlip: PayrollSlip = {
          ...payrollSlips[returnedIdx],
          total_days_worked: attList.length,
          total_late_days: lateDays,
          total_late_minutes: lateMinutes,
          base_wages: baseWages,
          deductions,
          net_payout: netPayout,
          payment_date: nowIso,
          attendance_ids: attList.map((a) => a.id),
          approval_status: 'PENDING_OWNER',
        };
        payrollSlips[returnedIdx] = updatedSlip;
        submittedSlips.push(updatedSlip);
      } else {
        const slip: PayrollSlip = {
          id: `slip-${Date.now()}-${userId}`,
          period: currentPeriod,
          user_id: user.id,
          user_name: user.name,
          role: user.role,
          total_days_worked: attList.length,
          total_late_days: lateDays,
          total_late_minutes: lateMinutes,
          base_wages: baseWages,
          deductions,
          net_payout: netPayout,
          payment_date: nowIso,
          attendance_ids: attList.map((a) => a.id),
          approval_status: 'PENDING_OWNER',
        };
        payrollSlips.unshift(slip);
        submittedSlips.push(slip);
      }
      totalEstimated += netPayout;
    }

    setStored('PAYROLL_SLIPS', payrollSlips);
    for (const s of submittedSlips) {
      fetch('/api/payroll-slips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(s),
      }).catch(() => { });
    }

    return { count: submittedSlips.length, totalEstimated };
  },

  generateAndPayPayroll(
    currentPeriod: string,
    accountant: User,
    options?: { targetUserId?: string; monthKey?: string }
  ): { count: number; totalPaid: number } {
    const attendances = this.getAttendances();
    const payrollSlips: PayrollSlip[] = this.getPayrollSlips();

    const unpaidAttIds = new Set(attendances.filter((a) => !a.is_paid).map((a) => a.id));

    // Hanya slip yang SUDAH DISETUJUI OWNER dan absensinya benar-benar ada & belum dibayar
    const readySlips = payrollSlips.filter((s) => {
      if (s.approval_status !== 'APPROVED_OWNER') return false;
      if (options?.targetUserId && s.user_id !== options.targetUserId) return false;
      if (options?.monthKey) {
        const hasMonthAtt = (s.attendance_ids || []).some((aid) => {
          const att = attendances.find((a) => a.id === aid);
          return att && String(att.date || '').startsWith(options.monthKey!);
        });
        if (!hasMonthAtt && s.period !== currentPeriod) return false;
      }
      const hasUnpaid = (s.attendance_ids || []).some((aid) => unpaidAttIds.has(aid));
      return hasUnpaid;
    });

    if (readySlips.length === 0) return { count: 0, totalPaid: 0 };

    const payRef = `PAYROLL-${Date.now().toString().slice(-6)}`;
    const date = new Date().toISOString();
    let totalPaid = 0;
    const processedAttIds: string[] = [];

    for (const slip of readySlips) {
      totalPaid += Number(slip.net_payout) || 0;
      for (const aid of slip.attendance_ids || []) {
        const att = attendances.find((a) => a.id === aid);
        if (att && !att.is_paid) {
          att.is_paid = true;
          att.payroll_reference_id = slip.id;
          processedAttIds.push(att.id);
        }
      }
    }

    setStored('ATTENDANCES', attendances);

    const journals: JournalEntry[] = [
      {
        id: `gl-${payRef}-dr`,
        transaction_number: payRef,
        transaction_date: date,
        source_document_type: 'PAYROLL',
        source_document_id: payRef,
        account_code: '5-102',
        account_name: COA_MAP['5-102'],
        debit: totalPaid,
        credit: 0,
        description: `Pembayaran Gaji Karyawan Periode ${currentPeriod} (${processedAttIds.length} Kehadiran)`,
        status: 'APPROVED',
        created_by: accountant.id,
      },
      {
        id: `gl-${payRef}-cr`,
        transaction_number: payRef,
        transaction_date: date,
        source_document_type: 'PAYROLL',
        source_document_id: payRef,
        account_code: '1-102',
        account_name: COA_MAP['1-102'],
        debit: 0,
        credit: totalPaid,
        description: `Transfer Bank Pembayaran Gaji Karyawan #${payRef}`,
        status: 'APPROVED',
        created_by: accountant.id,
      },
    ];
    this.addJournals(journals);

    fetch('/api/payroll/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        attendanceIds: processedAttIds,
        payRef,
        totalPaid,
        period: currentPeriod,
        accountantId: accountant.id,
      }),
    }).catch(() => { });

    return { count: readySlips.length, totalPaid };
  },

  updatePayrollSlipByOwner(
    slipId: string,
    updates: {
      base_wages: number;
      deductions: number;
      approval_status: 'APPROVED_OWNER' | 'RETURNED_TO_ACCOUNTANT';
      owner_note?: string;
      ownerName: string;
    }
  ): PayrollSlip | null {
    const slips = this.getPayrollSlips();
    const idx = slips.findIndex((s) => s.id === slipId);
    if (idx === -1) return null;

    const netPayout = Math.max(0, Number(updates.base_wages) - Number(updates.deductions));
    slips[idx] = {
      ...slips[idx],
      base_wages: Number(updates.base_wages),
      deductions: Number(updates.deductions),
      net_payout: netPayout,
      approval_status: updates.approval_status,
      owner_note: updates.owner_note,
      approved_by: updates.ownerName,
      approved_at: new Date().toISOString(),
    };
    setStored('PAYROLL_SLIPS', slips);
    fetch('/api/payroll-slips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(slips[idx]),
    }).catch(() => { });
    return slips[idx];
  },

  // GENERAL LEDGER (Bersih / Kosong di awal, akan terisi otomatis saat transaksi berjalan)
  getJournals(): JournalEntry[] {
    return getStored<JournalEntry[]>('JOURNALS', []);
  },

  addJournals(entries: JournalEntry[]): void {
    const list = this.getJournals();
    const existingIds = new Set(list.map((j) => j.id));
    const uniqueNew = entries.filter((e) => !existingIds.has(e.id));
    if (uniqueNew.length === 0) return;
    list.unshift(...uniqueNew);
    setStored('JOURNALS', list);
  },

  // Bersihkan semua transaksi ke kondisi awal toko
  resetToDefaults(): void {
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'PRODUCTS');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'STOCK_MOVEMENTS');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'PURCHASES_EXPENSES');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'SALES');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'DELIVERY_ORDERS');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'KITCHEN_ORDERS');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'ATTENDANCES');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'PAYROLL_SLIPS');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'JOURNALS');
    localStorage.removeItem(STORAGE_KEY_PREFIX + 'CURRENT_USER');
  },

  // Sinkronisasi otomatis dengan Database MySQL Server
  async syncWithDatabase(): Promise<boolean> {
    try {
      const health = await apiClient.getHealth();
      if (!health || health.status !== 'connected') {
        return false;
      }

      const [dbUsers, dbProducts, dbTx, dbAtt, dbSales, dbJournals, dbMovements, dbDOs, dbKOs, dbSlips, dbSettings] = await Promise.all([
        apiClient.getUsers(),
        apiClient.getProducts(),
        apiClient.getPurchasesAndExpenses(),
        apiClient.getAttendances(),
        apiClient.getSales(),
        apiClient.getJournals(),
        apiClient.getStockMovements(),
        apiClient.getDeliveryOrders(),
        apiClient.getKitchenOrders(),
        apiClient.getPayrollSlips(),
        apiClient.getSettings().catch(() => null),
      ]);

      if (Array.isArray(dbUsers)) setStored('USERS', dbUsers);
      if (Array.isArray(dbProducts)) setStored('PRODUCTS', dbProducts);
      if (Array.isArray(dbTx)) setStored('PURCHASES_EXPENSES', dbTx);
      if (Array.isArray(dbAtt)) setStored('ATTENDANCES', dbAtt);
      if (Array.isArray(dbSales)) setStored('SALES', dbSales);
      if (Array.isArray(dbJournals)) setStored('JOURNALS', dbJournals);
      if (Array.isArray(dbMovements)) setStored('STOCK_MOVEMENTS', dbMovements);
      if (Array.isArray(dbDOs)) setStored('DELIVERY_ORDERS', dbDOs);
      if (Array.isArray(dbKOs)) setStored('KITCHEN_ORDERS', dbKOs);
      if (Array.isArray(dbSlips)) setStored('PAYROLL_SLIPS', dbSlips);
      if (dbSettings && dbSettings.payroll_disbursement_day) {
        try {
          localStorage.setItem(STORAGE_KEY_PREFIX + 'PAYROLL_DISBURSEMENT_DAY', String(dbSettings.payroll_disbursement_day));
        } catch {
          // Ignore
        }
      }
      return true;
    } catch (err) {
      console.warn('Sync with MySQL server failed or server offline, using local state:', err);
      return false;
    }
  },
};
