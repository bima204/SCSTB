import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const DB_CONFIG = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'SIMAK',
};

const DUMMY_PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="100%" height="100%" fill="#0f172a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#a3e635" font-family="monospace" font-size="14">VERIFIED WEBRTC SNAPSHOT</text></svg>'
  );

async function main() {
  const conn = await mysql.createConnection(DB_CONFIG);
  console.log('Connected to MySQL SIMAK. Cleaning transactional tables...');

  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  const tablesToClear = [
    'attendances',
    'delivery_complaints',
    'delivery_orders',
    'general_ledger',
    'kitchen_orders',
    'payroll_slips',
    'products',
    'purchase_items',
    'purchases_and_expenses',
    'sale_items',
    'sales',
    'stock_movements',
  ];
  for (const t of tablesToClear) {
    await conn.query(`TRUNCATE TABLE ${t}`);
  }
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');

  // Ensure shifts, COA, and users exist
  await conn.query(
    `INSERT IGNORE INTO shifts (id, shift_name, start_time, end_time, grace_period_minutes) VALUES
     ('shift-pagi', 'Shift Pagi (08:00 - 16:00)', '08:00:00', '16:00:00', 15),
     ('shift-siang', 'Shift Siang (13:00 - 21:00)', '13:00:00', '21:00:00', 15)`
  );

  const coas = [
    ['1-101', 'Kas Laci Kasir', 'ASSET', 'DEBIT', 'Uang tunai kasir operasional'],
    ['1-102', 'Kas di Bank (BCA/Mandiri)', 'ASSET', 'DEBIT', 'Saldo rekening bank & QRIS'],
    ['1-103', 'Piutang Usaha', 'ASSET', 'DEBIT', 'Tagihan piutang pihak ketiga'],
    ['1-104', 'Persediaan Barang Dagang', 'ASSET', 'DEBIT', 'Nilai persediaan barang di gudang'],
    ['2-101', 'Utang Usaha / Supplier', 'LIABILITY', 'CREDIT', 'Kewajiban hutang pembelian kredit'],
    ['2-102', 'Beban Gaji Terutang', 'LIABILITY', 'CREDIT', 'Kewajiban upah karyawan terutang'],
    ['3-101', 'Modal Pemilik', 'EQUITY', 'CREDIT', 'Setoran modal usaha awal'],
    ['3-102', 'Laba Ditahan', 'EQUITY', 'CREDIT', 'Akumulasi laba periode lalu'],
    ['3-103', 'Prive (Penarikan Pemilik)', 'EQUITY', 'DEBIT', 'Penarikan dana kas/bank oleh pemilik'],
    ['4-101', 'Pendapatan Penjualan', 'REVENUE', 'CREDIT', 'Pendapatan bruto penjualan'],
    ['5-101', 'Beban Pokok Penjualan (HPP)', 'EXPENSE', 'DEBIT', 'HPP penjualan barang'],
    ['5-102', 'Beban Gaji & Upah Karyawan', 'EXPENSE', 'DEBIT', 'Biaya gaji dan upah'],
    ['5-103', 'Beban Operasional Toko', 'EXPENSE', 'DEBIT', 'Pengeluaran operasional kas kecil'],
    ['5-104', 'Beban Selisih Stok & Kerusakan', 'EXPENSE', 'DEBIT', 'Barang rusak / kedaluwarsa'],
  ];
  for (const c of coas) {
    await conn.query(
      'INSERT IGNORE INTO chart_of_accounts (code, name, category, normal_balance, description) VALUES (?, ?, ?, ?, ?)',
      c
    );
  }

  const users = [
    ['usr-admin-1', 'Diki', 'diki@simak.local', 'admin', '202511001AG', 'shift-pagi', 130000, 25000, 1],
    ['usr-admin-2', 'Sodik', 'sodik@simak.local', 'distribusi', '202511002AP', 'shift-pagi', 130000, 25000, 1],
    ['usr-accountant-1', 'Karina', 'accountant@simak.local', 'accountant', '202511003AK', 'shift-pagi', 150000, 30000, 1],
    ['usr-owner-1', 'Denny Yulloh', 'owner@simak.local', 'owner', '12345', null, 0, 0, 1],
  ];
  for (const u of users) {
    await conn.query(
      `INSERT IGNORE INTO users (id, name, email, role, pin_code, shift_id, daily_wage, late_penalty_hourly, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      u
    );
  }

  // 1. Products (8 master barang)
  const products = [
    { id: 'prd-1', sku: 'SKU-BRS-01', barcode: '8991001001', name: 'Beras Premium Ramos 5Kg', category: 'Sembako', unit: 'karung', cost: 64000, sell: 74000, min: 15, stock: 0 },
    { id: 'prd-2', sku: 'SKU-MYK-02', barcode: '8991001002', name: 'Minyak Goreng Sania 2L', category: 'Sembako', unit: 'pouch', cost: 32000, sell: 37500, min: 20, stock: 0 },
    { id: 'prd-3', sku: 'SKU-TLR-03', barcode: '8991001003', name: 'Telur Ayam Ras Fresh 1Kg', category: 'Protein', unit: 'kg', cost: 24000, sell: 28000, min: 20, stock: 0 },
    { id: 'prd-4', sku: 'SKU-GUL-04', barcode: '8991001004', name: 'Gula Pasir Gulaku 1Kg', category: 'Sembako', unit: 'kg', cost: 14500, sell: 17500, min: 25, stock: 0 },
    { id: 'prd-5', sku: 'SKU-AYM-05', barcode: '8991001005', name: 'Ayam Potong Segar 1Kg', category: 'Protein', unit: 'kg', cost: 31000, sell: 36500, min: 15, stock: 0 },
    { id: 'prd-6', sku: 'SKU-TPG-06', barcode: '8991001006', name: 'Tepung Terigu Segitiga Biru 1Kg', category: 'Bahan Kue', unit: 'kg', cost: 11000, sell: 13500, min: 20, stock: 0 },
    { id: 'prd-7', sku: 'SKU-KCP-07', barcode: '8991001007', name: 'Kecap Manis Bango 520ml', category: 'Bumbu', unit: 'botol', cost: 20500, sell: 24500, min: 15, stock: 0 },
    { id: 'prd-8', sku: 'SKU-SSU-08', barcode: '8991001008', name: 'Susu UHT Full Cream 1L', category: 'Minuman', unit: 'kotak', cost: 16500, sell: 19500, min: 24, stock: 0 },
  ];

  for (const p of products) {
    await conn.query(
      `INSERT INTO products (id, sku, barcode, name, category, unit, cost_price, selling_price, current_stock, min_stock_alert)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [p.id, p.sku, p.barcode, p.name, p.category, p.unit, p.cost, p.sell, p.min]
    );
  }

  let glSeq = 1;
  const addJournal = async (
    txNum: string,
    dateTime: string,
    docType: 'SALE' | 'PURCHASE' | 'EXPENSE' | 'PAYROLL' | 'ADJUSTMENT',
    docId: string,
    acc: string,
    debit: number,
    credit: number,
    desc: string,
    status: 'PENDING' | 'APPROVED' | 'REJECTED',
    createdBy: string
  ) => {
    const id = `gl-seed-${String(glSeq++).padStart(4, '0')}`;
    await conn.query(
      `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, txNum, dateTime, docType, docId, acc, debit, credit, desc, status, createdBy]
    );
  };

  // Modal Awal Pemilik (1 Nov 2026) -> Rp 75.000.000 Bank + Rp 15.000.000 Kas Laci
  await addJournal('MDL-202611-01', '2026-11-01 08:00:00', 'ADJUSTMENT', 'modal-awal-nov', '1-102', 75000000, 0, 'Setoran Modal Awal Bank BCA Operasional', 'APPROVED', 'usr-owner-1');
  await addJournal('MDL-202611-01', '2026-11-01 08:00:00', 'ADJUSTMENT', 'modal-awal-nov', '3-101', 0, 75000000, 'Modal Pemilik (Denny Yulloh)', 'APPROVED', 'usr-owner-1');
  await addJournal('MDL-202611-02', '2026-11-01 08:05:00', 'ADJUSTMENT', 'modal-kas-nov', '1-101', 15000000, 0, 'Modal Kas Tunai Laci Operasional', 'APPROVED', 'usr-owner-1');
  await addJournal('MDL-202611-02', '2026-11-01 08:05:00', 'ADJUSTMENT', 'modal-kas-nov', '3-101', 0, 15000000, 'Modal Pemilik (Kas Operasional)', 'APPROVED', 'usr-owner-1');

  // 2. Purchases (6 batch pembelian besar sepanjang November - awal Desember 2026)
  const purchasePlans = [
    {
      id: 'tx-pur-1102',
      inv: 'NOTA-SPL-261102',
      supplier: 'PT Pangan Nusantara Jaya',
      method: 'BANK' as const,
      due: null,
      status: 'APPROVED' as const,
      date: '2026-11-02 09:30:00',
      items: [
        { pid: 'prd-1', qty: 450 },
        { pid: 'prd-2', qty: 500 },
        { pid: 'prd-4', qty: 450 },
      ],
    },
    {
      id: 'tx-pur-1105',
      inv: 'NOTA-SPL-261105',
      supplier: 'CV Ternak Sejahtera',
      method: 'CREDIT' as const,
      due: '2026-11-20',
      status: 'APPROVED' as const,
      paidDate: '2026-11-18 14:00:00',
      date: '2026-11-05 08:45:00',
      items: [
        { pid: 'prd-3', qty: 550 },
        { pid: 'prd-5', qty: 480 },
      ],
    },
    {
      id: 'tx-pur-1111',
      inv: 'NOTA-SPL-261111',
      supplier: 'PT Indofood Distribusi',
      method: 'BANK' as const,
      due: null,
      status: 'APPROVED' as const,
      date: '2026-11-11 10:15:00',
      items: [
        { pid: 'prd-6', qty: 400 },
        { pid: 'prd-7', qty: 350 },
        { pid: 'prd-8', qty: 450 },
      ],
    },
    {
      id: 'tx-pur-1118',
      inv: 'NOTA-SPL-261118',
      supplier: 'PT Pangan Nusantara Jaya',
      method: 'CREDIT' as const,
      due: '2026-12-10',
      status: 'APPROVED' as const,
      date: '2026-11-18 11:00:00',
      items: [
        { pid: 'prd-1', qty: 400 },
        { pid: 'prd-2', qty: 420 },
        { pid: 'prd-3', qty: 400 },
      ],
    },
    {
      id: 'tx-pur-1125',
      inv: 'NOTA-SPL-261125',
      supplier: 'CV Ternak Sejahtera',
      method: 'CASH' as const,
      due: null,
      status: 'APPROVED' as const,
      date: '2026-11-25 09:20:00',
      items: [
        { pid: 'prd-5', qty: 350 },
        { pid: 'prd-4', qty: 300 },
      ],
    },
    {
      id: 'tx-pur-1201',
      inv: 'NOTA-SPL-261201',
      supplier: 'PT Susu & Boga Mandiri',
      method: 'CREDIT' as const,
      due: '2026-12-20',
      status: 'PENDING' as const,
      date: '2026-12-01 13:10:00',
      items: [
        { pid: 'prd-6', qty: 150 },
        { pid: 'prd-8', qty: 200 },
      ],
    },
  ];

  let smSeq = 1;
  let piSeq = 1;
  for (const pur of purchasePlans) {
    let total = 0;
    for (const it of pur.items) {
      const prod = products.find((p) => p.id === it.pid)!;
      total += it.qty * prod.cost;
    }

    await conn.query(
      `INSERT INTO purchases_and_expenses (id, transaction_type, invoice_number, supplier_name, payment_method, due_date, total_amount, status, receipt_image_url, goods_image_url, notes, created_by, approved_by, approved_at, created_at)
       VALUES (?, 'PURCHASE', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'usr-admin-1', ?, ?, ?)`,
      [
        pur.id,
        pur.inv,
        pur.supplier,
        pur.method,
        pur.due,
        total,
        pur.status,
        DUMMY_PHOTO,
        DUMMY_PHOTO,
        `Penerimaan barang rutin dari ${pur.supplier}`,
        pur.status === 'APPROVED' ? 'usr-accountant-1' : null,
        pur.status === 'APPROVED' ? pur.date : null,
        pur.date,
      ]
    );

    for (const it of pur.items) {
      const prod = products.find((p) => p.id === it.pid)!;
      prod.stock += it.qty;
      await conn.query(
        `INSERT INTO purchase_items (id, purchase_id, product_id, quantity, unit_cost, subtotal) VALUES (?, ?, ?, ?, ?, ?)`,
        [`pi-seed-${piSeq++}`, pur.id, prod.id, it.qty, prod.cost, it.qty * prod.cost]
      );
      await conn.query(
        `INSERT INTO stock_movements (id, product_id, movement_type, quantity, cost_at_time, reference_id, reason, performed_by, created_at)
         VALUES (?, ?, 'IN_PURCHASE', ?, ?, ?, ?, 'usr-admin-1', ?)`,
        [`sm-seed-${smSeq++}`, prod.id, it.qty, prod.cost, pur.inv, `Pembelian ${pur.inv} (${pur.supplier})`, pur.date]
      );
    }

    const creditAcc = pur.method === 'CASH' ? '1-101' : pur.method === 'BANK' ? '1-102' : '2-101';
    await addJournal(pur.inv, pur.date, 'PURCHASE', pur.id, '1-104', total, 0, `Pembelian Persediaan ${pur.inv} (${pur.supplier})`, pur.status, 'usr-admin-1');
    await addJournal(pur.inv, pur.date, 'PURCHASE', pur.id, creditAcc, 0, total, `Pembayaran/Utang ${pur.inv} (${pur.method})`, pur.status, 'usr-admin-1');

    if (pur.paidDate) {
      const payRef = `PAY-${pur.inv}`;
      await addJournal(payRef, pur.paidDate, 'PURCHASE', pur.id, '2-101', total, 0, `Pelunasan Utang ${pur.inv} (${pur.supplier})`, 'APPROVED', 'usr-accountant-1');
      await addJournal(payRef, pur.paidDate, 'PURCHASE', pur.id, '1-102', 0, total, `Transfer Bank Pelunasan ${pur.inv}`, 'APPROVED', 'usr-accountant-1');
    }
  }

  // 3. Operational Expenses (6 biaya operasional sepanjang bulan)
  const expenses = [
    { id: 'tx-exp-1103', inv: 'EXP-261103', cat: 'BBM & Transportasi Armada', method: 'CASH' as const, amount: 450000, status: 'APPROVED' as const, date: '2026-11-03 15:00:00' },
    { id: 'tx-exp-1109', inv: 'EXP-261109', cat: 'Listrik & Air Gudang', method: 'BANK' as const, amount: 1250000, status: 'APPROVED' as const, date: '2026-11-09 10:30:00' },
    { id: 'tx-exp-1114', inv: 'EXP-261114', cat: 'Plastik, Karung & Kemasan', method: 'CASH' as const, amount: 320000, status: 'APPROVED' as const, date: '2026-11-14 14:20:00' },
    { id: 'tx-exp-1120', inv: 'EXP-261120', cat: 'BBM & Transportasi Armada', method: 'CASH' as const, amount: 520000, status: 'APPROVED' as const, date: '2026-11-20 16:40:00' },
    { id: 'tx-exp-1127', inv: 'EXP-261127', cat: 'Perawatan Freezer & Rak', method: 'BANK' as const, amount: 650000, status: 'APPROVED' as const, date: '2026-11-27 11:15:00' },
    { id: 'tx-exp-1202', inv: 'EXP-261202', cat: 'Konsumsi & Kebutuhan Gudang', method: 'CASH' as const, amount: 185000, status: 'PENDING' as const, date: '2026-12-02 10:00:00' },
  ];

  for (const exp of expenses) {
    await conn.query(
      `INSERT INTO purchases_and_expenses (id, transaction_type, invoice_number, payment_method, total_amount, status, receipt_image_url, expense_category, notes, created_by, approved_by, approved_at, created_at)
       VALUES (?, 'EXPENSE', ?, ?, ?, ?, ?, ?, ?, 'usr-accountant-1', ?, ?, ?)`,
      [
        exp.id,
        exp.inv,
        exp.method,
        exp.amount,
        exp.status,
        DUMMY_PHOTO,
        exp.cat,
        `Pengeluaran ${exp.cat}`,
        exp.status === 'APPROVED' ? 'usr-accountant-1' : null,
        exp.status === 'APPROVED' ? exp.date : null,
        exp.date,
      ]
    );
    const creditAcc = exp.method === 'CASH' ? '1-101' : '1-102';
    await addJournal(exp.inv, exp.date, 'EXPENSE', exp.id, '5-103', exp.amount, 0, `Beban ${exp.cat} (${exp.inv})`, exp.status, 'usr-accountant-1');
    await addJournal(exp.inv, exp.date, 'EXPENSE', exp.id, creditAcc, 0, exp.amount, `Pembayaran ${exp.cat} (${exp.method})`, exp.status, 'usr-accountant-1');
  }

  // 4. Stock Adjustments (2 kerusakan kecil)
  const adjustments = [
    { id: 'adj-1112', pid: 'prd-3', qty: 3, reason: 'Telur pecah saat bongkar muat', date: '2026-11-12 16:00:00' },
    { id: 'adj-1124', pid: 'prd-8', qty: 2, reason: 'Kemasan susu penyok/bocor di rak', date: '2026-11-24 15:30:00' },
  ];
  for (const adj of adjustments) {
    const prod = products.find((p) => p.id === adj.pid)!;
    prod.stock -= adj.qty;
    const loss = adj.qty * prod.cost;
    await conn.query(
      `INSERT INTO stock_movements (id, product_id, movement_type, quantity, cost_at_time, reference_id, reason, performed_by, created_at)
       VALUES (?, ?, 'OUT_DAMAGED', ?, ?, ?, ?, 'usr-admin-1', ?)`,
      [`sm-seed-${smSeq++}`, prod.id, adj.qty, prod.cost, adj.id, adj.reason, adj.date]
    );
    await addJournal(adj.id.toUpperCase(), adj.date, 'ADJUSTMENT', adj.id, '5-104', loss, 0, `Selisih/Kerusakan ${prod.name} (${adj.qty} ${prod.unit})`, 'APPROVED', 'usr-admin-1');
    await addJournal(adj.id.toUpperCase(), adj.date, 'ADJUSTMENT', adj.id, '1-104', 0, loss, `Pengurangan Persediaan ${prod.name}`, 'APPROVED', 'usr-admin-1');
  }

  // 5. Sales (14 transaksi penjualan grosir/MBG sepanjang November - awal Desember 2026 -> Laba Bersih Positif)
  const saleDays = [
    { day: '2026-11-03', method: 'QRIS' as const, items: [{ pid: 'prd-1', qty: 80 }, { pid: 'prd-2', qty: 90 }, { pid: 'prd-3', qty: 100 }] },
    { day: '2026-11-05', method: 'CASH' as const, items: [{ pid: 'prd-4', qty: 110 }, { pid: 'prd-6', qty: 80 }] },
    { day: '2026-11-07', method: 'QRIS' as const, items: [{ pid: 'prd-1', qty: 95 }, { pid: 'prd-5', qty: 100 }, { pid: 'prd-7', qty: 60 }] },
    { day: '2026-11-09', method: 'QRIS' as const, items: [{ pid: 'prd-2', qty: 110 }, { pid: 'prd-3', qty: 120 }] },
    { day: '2026-11-12', method: 'CASH' as const, items: [{ pid: 'prd-5', qty: 85 }, { pid: 'prd-8', qty: 100 }] },
    { day: '2026-11-14', method: 'QRIS' as const, items: [{ pid: 'prd-1', qty: 110 }, { pid: 'prd-2', qty: 105 }, { pid: 'prd-4', qty: 130 }] },
    { day: '2026-11-16', method: 'CASH' as const, items: [{ pid: 'prd-3', qty: 110 }, { pid: 'prd-6', qty: 95 }] },
    { day: '2026-11-19', method: 'QRIS' as const, items: [{ pid: 'prd-1', qty: 90 }, { pid: 'prd-5', qty: 125 }, { pid: 'prd-8', qty: 115 }] },
    { day: '2026-11-21', method: 'QRIS' as const, items: [{ pid: 'prd-2', qty: 100 }, { pid: 'prd-7', qty: 80 }] },
    { day: '2026-11-23', method: 'CASH' as const, items: [{ pid: 'prd-4', qty: 110 }, { pid: 'prd-3', qty: 95 }] },
    { day: '2026-11-25', method: 'QRIS' as const, items: [{ pid: 'prd-1', qty: 120 }, { pid: 'prd-5', qty: 110 }, { pid: 'prd-8', qty: 100 }] },
    { day: '2026-11-27', method: 'CASH' as const, items: [{ pid: 'prd-2', qty: 85 }, { pid: 'prd-6', qty: 85 }] },
    { day: '2026-11-29', method: 'QRIS' as const, items: [{ pid: 'prd-1', qty: 95 }, { pid: 'prd-3', qty: 120 }, { pid: 'prd-7', qty: 75 }] },
    { day: '2026-12-01', method: 'QRIS' as const, items: [{ pid: 'prd-2', qty: 75 }, { pid: 'prd-5', qty: 85 }] },
  ];

  let siSeq = 1;
  const createdSales: { id: string; receipt: string; day: string; total: number; items: any[] }[] = [];
  for (let i = 0; i < saleDays.length; i++) {
    const s = saleDays[i];
    const saleId = `sale-seed-${String(i + 1).padStart(3, '0')}`;
    const receipt = `TRX-2611${String(i + 1).padStart(4, '0')}`;
    const dateTime = `${s.day} 14:${String((i * 7) % 50 + 10).padStart(2, '0')}:00`;

    let subtotal = 0;
    let totalCogs = 0;
    const lineItemsForDo: any[] = [];
    for (const it of s.items) {
      const prod = products.find((p) => p.id === it.pid)!;
      subtotal += it.qty * prod.sell;
      totalCogs += it.qty * prod.cost;
      lineItemsForDo.push({
        product_id: prod.id,
        product_name: prod.name,
        quantity: it.qty,
        unit_price: prod.sell,
        unit_cogs: prod.cost,
        subtotal: it.qty * prod.sell,
      });
    }

    await conn.query(
      `INSERT INTO sales (id, receipt_number, payment_method, subtotal_amount, discount_amount, grand_total, paid_amount, change_amount, total_cogs, cashier_id, created_at)
       VALUES (?, ?, ?, ?, 0, ?, ?, 0, ?, 'usr-admin-1', ?)`,
      [saleId, receipt, s.method, subtotal, subtotal, subtotal, totalCogs, dateTime]
    );

    for (const it of s.items) {
      const prod = products.find((p) => p.id === it.pid)!;
      prod.stock -= it.qty;
      await conn.query(
        `INSERT INTO sale_items (id, sale_id, product_id, quantity, unit_price, unit_cogs, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [`si-seed-${siSeq++}`, saleId, prod.id, it.qty, prod.sell, prod.cost, it.qty * prod.sell]
      );
      await conn.query(
        `INSERT INTO stock_movements (id, product_id, movement_type, quantity, cost_at_time, reference_id, reason, performed_by, created_at)
         VALUES (?, ?, 'OUT_SALE', ?, ?, ?, ?, 'usr-admin-1', ?)`,
        [`sm-seed-${smSeq++}`, prod.id, it.qty, prod.cost, receipt, `Penjualan ${receipt}`, dateTime]
      );
    }

    const debitAcc = s.method === 'CASH' ? '1-101' : '1-102';
    await addJournal(receipt, dateTime, 'SALE', saleId, debitAcc, subtotal, 0, `Penerimaan Penjualan ${receipt} (${s.method})`, 'APPROVED', 'usr-admin-1');
    await addJournal(receipt, dateTime, 'SALE', saleId, '4-101', 0, subtotal, `Pendapatan Penjualan ${receipt}`, 'APPROVED', 'usr-admin-1');
    await addJournal(receipt, dateTime, 'SALE', saleId, '5-101', totalCogs, 0, `HPP Penjualan ${receipt}`, 'APPROVED', 'usr-admin-1');
    await addJournal(receipt, dateTime, 'SALE', saleId, '1-104', 0, totalCogs, `Pengurangan Persediaan ${receipt}`, 'APPROVED', 'usr-admin-1');

    createdSales.push({ id: saleId, receipt, day: s.day, total: subtotal, items: lineItemsForDo });
  }

  // Update final stock on products
  for (const p of products) {
    await conn.query('UPDATE products SET current_stock = ? WHERE id = ?', [p.stock, p.id]);
  }

  // 6. Kitchen Orders (4 pesanan mingguan Dapur MBG)
  const kitchenOrders = [
    {
      id: 'ko-seed-1',
      num: 'PO-MBG-2611W1',
      name: 'Dapur MBG Banjarnegara 01',
      phone: '0812-3456-7801',
      addr: 'Jl. Dipayuda No. 12, Banjarnegara',
      week: 'Minggu 1 (Nov 2026)',
      target: '2026-11-04',
      status: 'INVOICED',
      doNum: 'SJ-261104-01',
      invNum: createdSales[0].receipt,
      cost: 1620000,
      sell: 1894500,
      created: '2026-11-02 10:00:00',
    },
    {
      id: 'ko-seed-2',
      num: 'PO-MBG-2611W2',
      name: 'Dapur MBG Punggelan',
      phone: '0812-3456-7802',
      addr: 'Jl. Raya Punggelan Km. 4, Banjarnegara',
      week: 'Minggu 2 (Nov 2026)',
      target: '2026-11-11',
      status: 'INVOICED',
      doNum: 'SJ-261111-02',
      invNum: createdSales[3].receipt,
      cost: 1168000,
      sell: 1366000,
      created: '2026-11-09 09:00:00',
    },
    {
      id: 'ko-seed-3',
      num: 'PO-MBG-2611W3',
      name: 'Dapur MBG Mandiraja',
      phone: '0812-3456-7803',
      addr: 'Jl. Raya Mandiraja No. 45, Banjarnegara',
      week: 'Minggu 3 (Nov 2026)',
      target: '2026-11-19',
      status: 'SHIPPED',
      doNum: 'SJ-261119-03',
      invNum: null,
      cost: 2131000,
      sell: 2490500,
      created: '2026-11-17 11:00:00',
    },
    {
      id: 'ko-seed-4',
      num: 'PO-MBG-2612W1',
      name: 'Dapur MBG Banjarnegara 01',
      phone: '0812-3456-7801',
      addr: 'Jl. Dipayuda No. 12, Banjarnegara',
      week: 'Minggu 1 (Des 2026)',
      target: '2026-12-03',
      status: 'SHOPPING',
      doNum: null,
      invNum: null,
      cost: 1450000,
      sell: 1710000,
      created: '2026-12-01 08:30:00',
    },
  ];
  for (const ko of kitchenOrders) {
    await conn.query(
      `INSERT INTO kitchen_orders (id, order_number, kitchen_name, kitchen_phone, kitchen_address, week_label, delivery_target_date, items_json, total_estimated_cost, total_selling_amount, status, linked_do_number, linked_invoice_number, notes, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Denny Yulloh', ?)`,
      [
        ko.id,
        ko.num,
        ko.name,
        ko.phone,
        ko.addr,
        ko.week,
        ko.target,
        JSON.stringify([{ product_id: 'prd-1', product_name: 'Beras Premium Ramos 5Kg', unit: 'karung', quantity: 15, estimated_cost: 64000, selling_price: 74000 }]),
        ko.cost,
        ko.sell,
        ko.status,
        ko.doNum,
        ko.invNum,
        `Pesanan rutin ${ko.week}`,
        ko.created,
      ]
    );
  }

  // 7. Delivery Orders (5 Surat Jalan) + 2 Complaints/Retur
  const dos = [
    { id: 'do-seed-1', num: 'SJ-261104-01', sale: createdSales[0], cust: 'Dapur MBG Banjarnegara 01', addr: 'Jl. Dipayuda No. 12, Banjarnegara', date: '2026-11-04', status: 'DELIVERED', delAt: '2026-11-04 11:20:00', notes: 'Diterima lengkap oleh kepala dapur' },
    { id: 'do-seed-2', num: 'SJ-261111-02', sale: createdSales[3], cust: 'Dapur MBG Punggelan', addr: 'Jl. Raya Punggelan Km. 4, Banjarnegara', date: '2026-11-11', status: 'DELIVERED', delAt: '2026-11-11 10:45:00', notes: 'Retur 1 kg telur retak dicatat di SJ' },
    { id: 'do-seed-3', num: 'SJ-261119-03', sale: createdSales[7], cust: 'Dapur MBG Mandiraja', addr: 'Jl. Raya Mandiraja No. 45, Banjarnegara', date: '2026-11-19', status: 'DELIVERED', delAt: '2026-11-19 13:15:00', notes: 'Pengiriman tepat waktu' },
    { id: 'do-seed-4', num: 'SJ-261125-04', sale: createdSales[10], cust: 'Dapur MBG Wanadadi', addr: 'Jl. Raya Wanadadi No. 8, Banjarnegara', date: '2026-11-25', status: 'SHIPPED', delAt: null, notes: 'Dalam perjalanan armada Sodik' },
    { id: 'do-seed-5', num: 'SJ-261202-05', sale: createdSales[13], cust: 'Dapur MBG Banjarnegara 01', addr: 'Jl. Dipayuda No. 12, Banjarnegara', date: '2026-12-02', status: 'PENDING', delAt: null, notes: 'Siap muat gudang' },
  ];
  for (const d of dos) {
    await conn.query(
      `INSERT INTO delivery_orders (id, do_number, sale_id, sale_receipt_number, customer_name, customer_phone, shipping_address, driver_name, vehicle_number, delivery_date, status, is_standalone, revision_count, delivered_at, delivered_by, items_json, notes)
       VALUES (?, ?, ?, ?, ?, '0812-3456-7890', ?, 'Sodik (Distribusi)', 'R 8421 AK', ?, ?, 0, 0, ?, ?, ?, ?)`,
      [
        d.id,
        d.num,
        d.sale.id,
        d.sale.receipt,
        d.cust,
        d.addr,
        d.date,
        d.status,
        d.delAt,
        d.status === 'DELIVERED' ? 'Sodik' : null,
        JSON.stringify(d.sale.items),
        d.notes,
      ]
    );
  }

  await conn.query(
    `INSERT INTO delivery_complaints (id, do_number, issue_type, item_name, qty_affected, description, reported_by, reported_at, status, loss_amount, resolution_note, resolved_by, resolved_at)
     VALUES
     ('cmp-seed-1', 'SJ-261111-02', 'RUSAK', 'Telur Ayam Ras Fresh 1Kg', 1, '1 kg telur retak dalam perjalanan (dicatat di SJ)', 'Sodik', '2026-11-11 11:00:00', 'RESOLVED', 24000, 'Diganti stok baru pada pengiriman berikutnya', 'Karina', '2026-11-12 09:00:00'),
     ('cmp-seed-2', 'SJ-261119-03', 'KURANG', 'Susu UHT Full Cream 1L', 2, 'Selisih 2 kotak saat serah terima di dapur', 'Sodik', '2026-11-19 14:00:00', 'OPEN', null, null, null, null)`
  );

  // 8. Attendances (25 hari kerja November + 1-2 Desember untuk Diki, Sodik, Karina) & Payroll November 2026
  const staff = [
    { id: 'usr-admin-1', name: 'Diki', role: 'admin', wage: 130000, penalty: 25000 },
    { id: 'usr-admin-2', name: 'Sodik', role: 'distribusi', wage: 130000, penalty: 25000 },
    { id: 'usr-accountant-1', name: 'Karina', role: 'accountant', wage: 150000, penalty: 30000 },
  ];

  const novWorkDays: string[] = [];
  for (let d = 2; d <= 30; d++) {
    const dt = new Date(2026, 10, d);
    if (dt.getDay() !== 0) {
      novWorkDays.push(`2026-11-${String(d).padStart(2, '0')}`);
    }
  }

  const payrollSummary: Record<string, { days: number; lateDays: number; lateMins: number; base: number; ded: number; net: number; attIds: string[] }> = {};
  for (const st of staff) {
    payrollSummary[st.id] = { days: 0, lateDays: 0, lateMins: 0, base: 0, ded: 0, net: 0, attIds: [] };
  }

  let attSeq = 1;
  for (let idx = 0; idx < novWorkDays.length; idx++) {
    const day = novWorkDays[idx];
    for (let sIdx = 0; sIdx < staff.length; sIdx++) {
      const st = staff[sIdx];
      const isLate = (idx + sIdx) % 9 === 4;
      const lateMins = isLate ? 25 : 0;
      const status = isLate ? 'LATE' : 'PRESENT';
      const clockIn = isLate ? '08:25:00' : '07:55:00';
      const ded = isLate ? st.penalty : 0;
      const netWage = st.wage - ded;
      const attId = `att-nov-${String(attSeq++).padStart(3, '0')}`;

      payrollSummary[st.id].days += 1;
      if (isLate) payrollSummary[st.id].lateDays += 1;
      payrollSummary[st.id].lateMins += lateMins;
      payrollSummary[st.id].base += st.wage;
      payrollSummary[st.id].ded += ded;
      payrollSummary[st.id].net += netWage;
      payrollSummary[st.id].attIds.push(attId);

      await conn.query(
        `INSERT INTO attendances (id, user_id, shift_id, date, clock_in_time, clock_out_time, status, late_minutes, calculated_wage, photo_in_url, photo_out_url, is_paid, payroll_reference_id)
         VALUES (?, ?, 'shift-pagi', ?, ?, '16:05:00', ?, ?, ?, ?, ?, 1, ?)`,
        [attId, st.id, day, clockIn, status, lateMins, netWage, DUMMY_PHOTO, DUMMY_PHOTO, `PAY-202611-${st.id}`]
      );
    }
  }

  // Payroll slips for November 2026 (Approved by Owner + posted to GL)
  let totalPayrollNov = 0;
  for (const st of staff) {
    const sum = payrollSummary[st.id];
    totalPayrollNov += sum.net;
    await conn.query(
      `INSERT INTO payroll_slips (id, period, user_id, user_name, role, total_days_worked, total_late_days, total_late_minutes, base_wages, deductions, net_payout, payment_date, attendance_ids_json, approval_status, approved_by, approved_at)
       VALUES (?, 'November 2026', ?, ?, ?, ?, ?, ?, ?, ?, ?, '2026-11-30 17:00:00', ?, 'APPROVED_OWNER', 'Denny Yulloh', '2026-11-30 17:15:00')`,
      [
        `slip-nov-${st.id}`,
        st.id,
        st.name,
        st.role,
        sum.days,
        sum.lateDays,
        sum.lateMins,
        sum.base,
        sum.ded,
        sum.net,
        JSON.stringify(sum.attIds),
      ]
    );
  }
  await addJournal('PAY-NOV-2026', '2026-11-30 17:00:00', 'PAYROLL', 'payroll-nov-2026', '5-102', totalPayrollNov, 0, 'Beban Gaji Karyawan Periode November 2026', 'APPROVED', 'usr-accountant-1');
  await addJournal('PAY-NOV-2026', '2026-11-30 17:00:00', 'PAYROLL', 'payroll-nov-2026', '1-102', 0, totalPayrollNov, 'Transfer Bank Gaji Karyawan November 2026', 'APPROVED', 'usr-accountant-1');

  // Unpaid attendances for 1-2 Desember 2026
  for (const day of ['2026-12-01', '2026-12-02']) {
    for (const st of staff) {
      const attId = `att-dec-${day.slice(-2)}-${st.id}`;
      await conn.query(
        `INSERT INTO attendances (id, user_id, shift_id, date, clock_in_time, clock_out_time, status, late_minutes, calculated_wage, photo_in_url, photo_out_url, is_paid)
         VALUES (?, ?, 'shift-pagi', ?, '07:54:00', ?, 'PRESENT', 0, ?, ?, ?, 0)`,
        [attId, st.id, day, day === '2026-12-01' ? '16:02:00' : null, st.wage, DUMMY_PHOTO, day === '2026-12-01' ? DUMMY_PHOTO : null]
      );
    }
  }

  // Verify counts and GL balance
  const [tables] = await conn.query('SHOW TABLES');
  console.log('\n=== SEED SUMMARY ===');
  for (const r of tables as any[]) {
    const t = Object.values(r)[0] as string;
    const [[c]]: any = await conn.query(`SELECT COUNT(*) as cnt FROM ${t}`);
    console.log(`${t}: ${c.cnt}`);
  }
  const [[glBalance]]: any = await conn.query(
    `SELECT SUM(debit) as total_debit, SUM(credit) as total_credit FROM general_ledger WHERE status = 'APPROVED'`
  );
  console.log(`GL Approved Balance -> Debit: ${glBalance.total_debit} | Credit: ${glBalance.total_credit}`);

  await conn.end();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
