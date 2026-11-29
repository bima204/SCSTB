import {
  JournalEntry,
  PaymentMethod,
  PurchaseItem,
  TransactionStatus,
  Shift,
  AttendanceStatus,
} from '../types/accounting';

export const COA_MAP: Record<string, string> = {
  '1-101': 'Kas Laci Kasir',
  '1-102': 'Kas di Bank (BCA/Mandiri)',
  '1-103': 'Piutang Usaha',
  '1-104': 'Persediaan Barang Dagang',
  '2-101': 'Utang Usaha / Supplier',
  '2-102': 'Beban Gaji Terutang',
  '3-101': 'Modal Pemilik',
  '3-102': 'Laba Ditahan',
  '3-103': 'Prive (Penarikan Pemilik)',
  '4-101': 'Pendapatan Penjualan',
  '5-101': 'Beban Pokok Penjualan (HPP)',
  '5-102': 'Beban Gaji & Upah Karyawan',
  '5-103': 'Beban Operasional Toko',
  '5-104': 'Beban Selisih Stok & Kerusakan',
};

/**
 * Calculates new Moving Average Cost Price (HPP) after receiving new stock:
 * New HPP = ((Current Stock * Current Cost) + (Incoming Qty * Incoming Unit Cost)) / (Current Stock + Incoming Qty)
 */
export function calculateMovingAverageHPP(
  currentStock: number,
  currentCost: number,
  incomingQty: number,
  incomingCost: number
): number {
  if (incomingQty <= 0) return currentCost;
  const existingValuation = Math.max(0, currentStock) * currentCost;
  const incomingValuation = incomingQty * incomingCost;
  const totalStock = Math.max(0, currentStock) + incomingQty;
  if (totalStock === 0) return incomingCost;
  return Math.round((existingValuation + incomingValuation) / totalStock);
}

/**
 * Validates that debit sum equals credit sum.
 */
export function validateDoubleEntry(entries: JournalEntry[]): boolean {
  const totalDebit = entries.reduce((acc, curr) => acc + curr.debit, 0);
  const totalCredit = entries.reduce((acc, curr) => acc + curr.credit, 0);
  return Math.abs(totalDebit - totalCredit) < 0.01;
}

/**
 * Auto-Journal Generator for Supplier Purchase
 * Debit: 1-104 Persediaan Barang Dagang
 * Credit: 2-101 Utang Supplier (if CREDIT) or 1-101/1-102 Kas/Bank
 */
export function generatePurchaseJournals(params: {
  transactionId: string;
  invoiceNumber: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  userId: string;
  supplierName?: string;
  transactionDate?: string;
}): JournalEntry[] {
  const date = params.transactionDate || new Date().toISOString();
  const desc = `Pembelian Barang Dagang ${params.invoiceNumber} (${params.supplierName || 'Pemasok'})`;

  let creditAccount = '2-101'; // Utang
  if (params.paymentMethod === 'CASH') creditAccount = '1-101';
  if (params.paymentMethod === 'BANK') creditAccount = '1-102';

  const debitEntry: JournalEntry = {
    id: `gl-${params.transactionId}-dr`,
    transaction_number: params.invoiceNumber,
    transaction_date: date,
    source_document_type: 'PURCHASE',
    source_document_id: params.transactionId,
    account_code: '1-104',
    account_name: COA_MAP['1-104'],
    debit: params.totalAmount,
    credit: 0,
    description: desc,
    status: params.status,
    created_by: params.userId,
  };

  const creditEntry: JournalEntry = {
    id: `gl-${params.transactionId}-cr`,
    transaction_number: params.invoiceNumber,
    transaction_date: date,
    source_document_type: 'PURCHASE',
    source_document_id: params.transactionId,
    account_code: creditAccount,
    account_name: COA_MAP[creditAccount],
    debit: 0,
    credit: params.totalAmount,
    description: desc,
    status: params.status,
    created_by: params.userId,
  };

  return [debitEntry, creditEntry];
}

/**
 * Auto-Journal Generator for POS Sale
 * Pair 1:
 *   Debit: 1-101 Kas Laci (or 1-102 Bank for QRIS)
 *   Credit: 4-101 Pendapatan Penjualan
 * Pair 2:
 *   Debit: 5-101 Beban Pokok Penjualan (HPP)
 *   Credit: 1-104 Persediaan Barang Dagang
 */
export function generateSaleJournals(params: {
  saleId: string;
  receiptNumber: string;
  grandTotal: number;
  totalCogs: number;
  paymentMethod: 'CASH' | 'QRIS' | 'CREDIT';
  userId: string;
  transactionDate?: string;
}): JournalEntry[] {
  const date = params.transactionDate || new Date().toISOString();
  let debitAccount = '1-101';
  if (params.paymentMethod === 'QRIS') debitAccount = '1-102';
  if (params.paymentMethod === 'CREDIT') debitAccount = '1-103'; // Piutang Usaha

  const desc = `Penjualan Kasir POS #${params.receiptNumber} (${params.paymentMethod})`;

  return [
    {
      id: `gl-${params.saleId}-dr-cash`,
      transaction_number: params.receiptNumber,
      transaction_date: date,
      source_document_type: 'SALE',
      source_document_id: params.saleId,
      account_code: debitAccount,
      account_name: COA_MAP[debitAccount] || 'Piutang Usaha',
      debit: params.grandTotal,
      credit: 0,
      description: desc,
      status: 'APPROVED',
      created_by: params.userId,
    },
    {
      id: `gl-${params.saleId}-cr-rev`,
      transaction_number: params.receiptNumber,
      transaction_date: date,
      source_document_type: 'SALE',
      source_document_id: params.saleId,
      account_code: '4-101',
      account_name: COA_MAP['4-101'],
      debit: 0,
      credit: params.grandTotal,
      description: desc,
      status: 'APPROVED',
      created_by: params.userId,
    },
    {
      id: `gl-${params.saleId}-dr-cogs`,
      transaction_number: params.receiptNumber,
      transaction_date: date,
      source_document_type: 'SALE',
      source_document_id: params.saleId,
      account_code: '5-101',
      account_name: COA_MAP['5-101'],
      debit: params.totalCogs,
      credit: 0,
      description: `HPP Penjualan POS #${params.receiptNumber}`,
      status: 'APPROVED',
      created_by: params.userId,
    },
    {
      id: `gl-${params.saleId}-cr-inv`,
      transaction_number: params.receiptNumber,
      transaction_date: date,
      source_document_type: 'SALE',
      source_document_id: params.saleId,
      account_code: '1-104',
      account_name: COA_MAP['1-104'],
      debit: 0,
      credit: params.totalCogs,
      description: `Pengurangan Persediaan Penjualan #${params.receiptNumber}`,
      status: 'APPROVED',
      created_by: params.userId,
    },
  ];
}

/**
 * Auto-Journal Generator for Quick Daily Expense (Kas Keluar Cepat)
 * Debit: 5-103 Beban Operasional Toko
 * Credit: 1-101 Kas Laci Kasir (or 1-102 Bank)
 */
export function generateExpenseJournals(params: {
  transactionId: string;
  invoiceNumber: string;
  category: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  status: TransactionStatus;
  userId: string;
  notes?: string;
  transactionDate?: string;
}): JournalEntry[] {
  const date = params.transactionDate || new Date().toISOString();
  const desc = `Beban Operasional: ${params.category} (${params.notes || 'Pengeluaran Kas Laci'})`;
  const creditAccount = params.paymentMethod === 'BANK' ? '1-102' : '1-101';

  return [
    {
      id: `gl-${params.transactionId}-dr`,
      transaction_number: params.invoiceNumber,
      transaction_date: date,
      source_document_type: 'EXPENSE',
      source_document_id: params.transactionId,
      account_code: '5-103',
      account_name: COA_MAP['5-103'],
      debit: params.totalAmount,
      credit: 0,
      description: desc,
      status: params.status,
      created_by: params.userId,
    },
    {
      id: `gl-${params.transactionId}-cr`,
      transaction_number: params.invoiceNumber,
      transaction_date: date,
      source_document_type: 'EXPENSE',
      source_document_id: params.transactionId,
      account_code: creditAccount,
      account_name: COA_MAP[creditAccount],
      debit: 0,
      credit: params.totalAmount,
      description: desc,
      status: params.status,
      created_by: params.userId,
    },
  ];
}

/**
 * Auto-Journal Generator for Stock Damaged/Expired Adjustment
 * Debit: 5-104 Beban Selisih Stok & Kerusakan
 * Credit: 1-104 Persediaan Barang Dagang
 */
export function generateStockAdjustmentJournals(params: {
  adjustmentId: string;
  refNumber: string;
  totalLossValuation: number;
  productName: string;
  userId: string;
  reason?: string;
}): JournalEntry[] {
  const date = new Date().toISOString();
  const desc = `Penyesuaian Barang Rusak/Expired: ${params.productName} (${params.reason || 'Pemusnahan'})`;

  return [
    {
      id: `gl-${params.adjustmentId}-dr`,
      transaction_number: params.refNumber,
      transaction_date: date,
      source_document_type: 'ADJUSTMENT',
      source_document_id: params.adjustmentId,
      account_code: '5-104',
      account_name: COA_MAP['5-104'],
      debit: params.totalLossValuation,
      credit: 0,
      description: desc,
      status: 'APPROVED',
      created_by: params.userId,
    },
    {
      id: `gl-${params.adjustmentId}-cr`,
      transaction_number: params.refNumber,
      transaction_date: date,
      source_document_type: 'ADJUSTMENT',
      source_document_id: params.adjustmentId,
      account_code: '1-104',
      account_name: COA_MAP['1-104'],
      debit: 0,
      credit: params.totalLossValuation,
      description: desc,
      status: 'APPROVED',
      created_by: params.userId,
    },
  ];
}

/**
 * Attendance evaluation: Evaluates clock-in time against shift start_time + grace_period_minutes.
 */
export function evaluateAttendanceStatus(
  clockInTime: string, // "08:16:00"
  shift: Shift,
  dailyWage: number,
  latePenaltyHourly: number
): { status: AttendanceStatus; lateMinutes: number; calculatedWage: number } {
  const [shiftH, shiftM] = shift.start_time.split(':').map(Number);
  const [inH, inM] = clockInTime.split(':').map(Number);

  const shiftTotalMinutes = shiftH * 60 + shiftM;
  const inTotalMinutes = inH * 60 + inM;
  const lateMinutes = inTotalMinutes - (shiftTotalMinutes + shift.grace_period_minutes);

  if (lateMinutes <= 0) {
    return {
      status: 'PRESENT',
      lateMinutes: 0,
      calculatedWage: dailyWage,
    };
  }

  // Deduct late penalty proportional to fraction of hour (or penalty tier)
  const penaltyHours = Math.ceil(lateMinutes / 60);
  const penalty = penaltyHours * latePenaltyHourly;
  const calculatedWage = Math.max(0, dailyWage - penalty);

  return {
    status: 'LATE',
    lateMinutes,
    calculatedWage,
  };
}
