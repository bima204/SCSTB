export type UserRole = 'admin' | 'distribusi' | 'cashier' | 'accountant' | 'owner';

export type PaymentMethod = 'CASH' | 'BANK' | 'CREDIT' | 'QRIS';
export type TransactionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type StockMovementType = 'IN_PURCHASE' | 'OUT_SALE' | 'OUT_DAMAGED' | 'ADJUSTMENT';
export type AttendanceStatus = 'PRESENT' | 'LATE' | 'ABSENT';
export type COACategory = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
export type NormalBalance = 'DEBIT' | 'CREDIT';

export interface Shift {
  id: string;
  shift_name: string;
  start_time: string; // HH:mm:ss
  end_time: string;   // HH:mm:ss
  grace_period_minutes: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  pin_code: string;
  shift_id?: string;
  daily_wage: number;
  late_penalty_hourly: number;
  is_active: boolean;
  signature_url?: string;
}

export interface ChartOfAccount {
  code: string;
  name: string;
  category: COACategory;
  normal_balance: NormalBalance;
  description: string;
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  cost_price: number; // Moving average HPP
  selling_price: number;
  current_stock: number;
  min_stock_alert: number;
}

export interface StockMovement {
  id: string;
  product_id: string;
  product_name?: string;
  movement_type: StockMovementType;
  quantity: number; // positive or negative
  cost_at_time: number;
  reference_id: string;
  reason?: string;
  performed_by: string;
  created_at: string;
}

export interface PurchaseItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_cost: number;
  subtotal: number;
}

export interface PurchaseAndExpense {
  id: string;
  transaction_type: 'PURCHASE' | 'EXPENSE';
  invoice_number: string;
  supplier_name?: string;
  payment_method: PaymentMethod;
  due_date?: string;
  total_amount: number;
  status: TransactionStatus;
  receipt_image_url: string; // WebP live capture watermark
  goods_image_url?: string;  // WebP live capture watermark (mandatory for PURCHASE)
  expense_category?: string; // Plastik/Kemasan, Bensin, Listrik/Air, Konsumsi, etc.
  notes?: string;
  rejected_reason?: string;
  items?: PurchaseItem[];
  created_by: string;
  creator_name?: string;
  approved_by?: string;
  approved_at?: string;
  is_paid?: boolean;
  paid_at?: string;
  created_at: string;
}

export interface SaleItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  unit_cogs: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  receipt_number: string;
  customer_name?: string;
  customer_phone?: string;
  customer_address?: string;
  payment_method: 'CASH' | 'QRIS' | 'CREDIT';
  payment_status: 'PAID' | 'UNPAID';
  due_date?: string;
  subtotal_amount: number;
  discount_amount: number;
  grand_total: number;
  paid_amount: number;
  change_amount: number;
  total_cogs: number;
  items: SaleItem[];
  cashier_id: string;
  cashier_name?: string;
  notes?: string;
  is_invoice_locked?: boolean;
  receipt_note_entered?: boolean;
  created_at: string;
}

export interface DeliveryComplaint {
  id: string;
  do_number: string;
  issue_type: 'KURANG' | 'RUSAK' | 'SALAH_KIRIM' | 'MINTA_GANTI' | 'LAINNYA';
  item_name: string;
  qty_affected: number;
  description: string;
  photo_url?: string;
  reported_by: string;
  reported_at: string;
  status: 'OPEN' | 'RESOLVED';
  loss_amount?: number;
  resolution_note?: string;
  resolved_by?: string;
  resolved_at?: string;
}

export interface DeliveryOrder {
  id: string;
  do_number: string;
  sale_id: string;
  sale_receipt_number: string;
  customer_name: string;
  customer_phone?: string;
  shipping_address: string;
  driver_name?: string;
  vehicle_number?: string;
  delivery_date: string;
  status: 'PENDING' | 'SHIPPED' | 'DELIVERED';
  is_standalone?: boolean;
  revision_count?: number;
  revised_at?: string;
  delivery_photo_url?: string;
  delivered_at?: string;
  delivered_by?: string;
  return_notes?: string;
  complaints?: DeliveryComplaint[];
  items: {
    product_id: string;
    product_name: string;
    quantity: number;
    unit: string;
    delivery_date?: string;
    notes?: string;
  }[];
  notes?: string;
  created_at: string;
}

export interface Attendance {
  id: string;
  user_id: string;
  user_name?: string;
  shift_id: string;
  shift_name?: string;
  date: string;
  clock_in_time: string;
  clock_out_time?: string;
  status: AttendanceStatus;
  late_minutes: number;
  calculated_wage: number;
  photo_in_url: string;
  photo_out_url?: string;
  is_paid: boolean;
  payroll_reference_id?: string;
  created_at: string;
}

export interface JournalEntry {
  id: string;
  transaction_number: string;
  transaction_date: string;
  source_document_type: 'SALE' | 'PURCHASE' | 'EXPENSE' | 'PAYROLL' | 'ADJUSTMENT';
  source_document_id: string;
  account_code: string;
  account_name?: string;
  debit: number;
  credit: number;
  description: string;
  status: TransactionStatus;
  created_by: string;
}

export interface PayrollSlip {
  id: string;
  period: string; // e.g. "November 2026"
  user_id: string;
  user_name: string;
  role: UserRole;
  total_days_worked: number;
  total_late_days: number;
  total_late_minutes: number;
  base_wages: number;
  deductions: number;
  net_payout: number;
  payment_date: string;
  attendance_ids: string[];
  approval_status?: 'PENDING_OWNER' | 'APPROVED_OWNER' | 'RETURNED_TO_ACCOUNTANT';
  owner_note?: string;
  approved_by?: string;
  approved_at?: string;
}

export interface KitchenOrderItem {
  product_id: string;
  product_name: string;
  quantity: number;
  unit: string;
  estimated_cost: number;
  selling_price: number;
  delivery_date?: string;
}

export interface KitchenOrder {
  id: string;
  order_number: string;
  kitchen_name: string;
  kitchen_phone?: string;
  kitchen_address: string;
  week_label: string;
  delivery_target_date: string;
  items: KitchenOrderItem[];
  total_estimated_cost: number;
  total_selling_amount: number;
  status: 'REQUESTED' | 'SHOPPING' | 'SHIPPED' | 'INVOICED' | 'REJECTED';
  rejection_reason?: string;
  linked_do_number?: string;
  linked_invoice_number?: string;
  notes?: string;
  created_by: string;
  created_at: string;
}
