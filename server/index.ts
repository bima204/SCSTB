import express from 'express';
import cors from 'cors';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = Number(process.env.SERVER_PORT) || 3001;

// Database Pool Connection to SIMAK
export const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'SIMAK',
  decimalNumbers: true,
  dateStrings: ['DATE'],
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

app.use(cors());
// Set body limit higher for WebP live image payloads
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Health Check & DB Connection status
app.get('/api/health', async (req, res) => {
  try {
    const [rows]: any = await pool.query('SELECT 1 + 1 AS solution;');
    res.json({
      status: 'connected',
      database: process.env.DB_NAME || 'SIMAK',
      time: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

// 1. USERS & SHIFTS
app.get('/api/users', async (req, res) => {
  try {
    const [users]: any = await pool.query('SELECT * FROM users WHERE is_active = 1;');
    res.json(users);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    const { id, name, email, role, pin_code, shift_id, daily_wage, late_penalty_hourly, is_active, signature_url } = req.body;
    await pool.query(
      `INSERT INTO users (id, name, email, role, pin_code, shift_id, daily_wage, late_penalty_hourly, is_active, signature_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, name, email, role, pin_code, shift_id || 'shift-pagi', daily_wage || 0, late_penalty_hourly || 0, is_active ? 1 : 0, signature_url || null]
    );
    res.json({ success: true, id });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const fields = req.body;
    const allowed = ['name', 'email', 'role', 'pin_code', 'shift_id', 'daily_wage', 'late_penalty_hourly', 'is_active', 'signature_url'];
    const updates: string[] = [];
    const values: any[] = [];
    for (const key of allowed) {
      if (fields[key] !== undefined) {
        updates.push(`${key} = ?`);
        values.push(key === 'is_active' ? (fields[key] ? 1 : 0) : fields[key]);
      }
    }
    if (updates.length > 0) {
      values.push(id);
      const [result]: any = await pool.query(`UPDATE users SET ${updates.join(', ')} WHERE id = ?;`, values);
      if (result.affectedRows === 0 && fields.name && fields.email && fields.role && fields.pin_code) {
        await pool.query(
          `INSERT INTO users (id, name, email, role, pin_code, shift_id, daily_wage, late_penalty_hourly, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            fields.name,
            fields.email,
            fields.role,
            fields.pin_code,
            fields.shift_id || 'shift-pagi',
            fields.daily_wage || 0,
            fields.late_penalty_hourly || 0,
            fields.is_active === false ? 0 : 1,
          ]
        );
      }
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM users WHERE id = ?;', [id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/:id/pin', async (req, res) => {
  try {
    const { id } = req.params;
    const { current_pin, new_pin } = req.body;
    if (!new_pin || typeof new_pin !== 'string' || new_pin.trim().length < 4 || new_pin.trim().length > 32) {
      return res.status(400).json({ error: 'PIN baru harus 4–32 karakter.' });
    }

    const [rows]: any = await pool.query('SELECT pin_code FROM users WHERE id = ?;', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan.' });
    }
    if (rows[0].pin_code !== current_pin) {
      return res.status(400).json({ error: 'PIN lama tidak cocok.' });
    }

    await pool.query('UPDATE users SET pin_code = ? WHERE id = ?;', [new_pin, id]);
    res.json({ success: true, message: 'PIN berhasil diupdate.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/shifts', async (req, res) => {
  try {
    const [shifts]: any = await pool.query('SELECT * FROM shifts;');
    res.json(shifts);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. CHART OF ACCOUNTS
app.get('/api/coa', async (req, res) => {
  try {
    const [coa]: any = await pool.query('SELECT * FROM chart_of_accounts;');
    res.json(coa);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. PRODUCTS
app.get('/api/products', async (req, res) => {
  try {
    const [products]: any = await pool.query('SELECT * FROM products ORDER BY name ASC;');
    res.json(products);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const { id, sku, barcode, name, category, unit, cost_price, selling_price, current_stock, min_stock_alert } = req.body;
    const prodId = id || `prd-${Date.now()}`;
    await pool.query(
      `INSERT INTO products (id, sku, barcode, name, category, unit, cost_price, selling_price, current_stock, min_stock_alert)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [prodId, sku, barcode || prodId, name, category, unit, cost_price || 0, selling_price || 0, current_stock || 0, min_stock_alert || 5]
    );
    res.json({ success: true, id: prodId, message: 'Produk berhasil ditambahkan' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const { sku, barcode, name, category, unit, cost_price, selling_price, current_stock, min_stock_alert } = req.body;
    await pool.query(
      `UPDATE products 
       SET sku = ?, barcode = ?, name = ?, category = ?, unit = ?, cost_price = ?, selling_price = ?, current_stock = ?, min_stock_alert = ?
       WHERE id = ?`,
      [sku, barcode, name, category, unit, cost_price, selling_price, current_stock, min_stock_alert, req.params.id]
    );
    res.json({ success: true, message: 'Produk berhasil diperbarui' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Produk berhasil dihapus' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. STOCK MOVEMENTS
app.get('/api/stock-movements', async (req, res) => {
  try {
    const [movements]: any = await pool.query(
      `SELECT sm.*, p.name AS product_name 
       FROM stock_movements sm
       LEFT JOIN products p ON sm.product_id = p.id
       ORDER BY sm.created_at DESC;`
    );
    res.json(movements);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. PURCHASES AND EXPENSES
app.get('/api/purchases-expenses', async (req, res) => {
  try {
    const [list]: any = await pool.query(
      `SELECT pe.*, u.name AS creator_name 
       FROM purchases_and_expenses pe
       LEFT JOIN users u ON pe.created_by = u.id
       ORDER BY pe.created_at DESC;`
    );

    // Fetch line items for each purchase
    for (const item of list) {
      if (item.transaction_type === 'PURCHASE') {
        const [items]: any = await pool.query(
          `SELECT pi.*, p.name AS product_name
           FROM purchase_items pi
           LEFT JOIN products p ON pi.product_id = p.id
           WHERE pi.purchase_id = ?`,
          [item.id]
        );
        item.items = items;
      }
    }

    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST Purchase
app.post('/api/purchases', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const {
      invoice_number,
      supplier_name,
      payment_method,
      due_date,
      total_amount,
      receipt_image_url,
      goods_image_url,
      notes,
      items,
      created_by,
      creator_name,
    } = req.body;

    const purchaseId = req.body.id || `tx-pur-${Date.now()}`;

    await conn.query(
      `INSERT INTO purchases_and_expenses 
       (id, transaction_type, invoice_number, supplier_name, payment_method, due_date, total_amount, status, receipt_image_url, goods_image_url, notes, created_by)
       VALUES (?, 'PURCHASE', ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?)`,
      [
        purchaseId,
        invoice_number,
        supplier_name,
        payment_method,
        due_date || null,
        total_amount,
        receipt_image_url,
        goods_image_url,
        notes || null,
        created_by,
      ]
    );

    // Insert purchase items & update product stock + HPP
    if (items && items.length > 0) {
      for (const item of items) {
        const itemId = `pi-${Date.now()}-${item.product_id}`;
        await conn.query(
          `INSERT INTO purchase_items (id, purchase_id, product_id, quantity, unit_cost, subtotal)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [itemId, purchaseId, item.product_id, item.quantity, item.unit_cost, item.subtotal]
        );

        // Fetch current product to calculate moving average HPP
        const [prods]: any = await conn.query('SELECT * FROM products WHERE id = ?', [item.product_id]);
        if (prods.length > 0) {
          const prod = prods[0];
          const currentStock = prod.current_stock;
          const currentCost = Number(prod.cost_price);
          const inQty = item.quantity;
          const inCost = Number(item.unit_cost);

          const totalStock = Math.max(0, currentStock) + inQty;
          const newHpp =
            totalStock === 0
              ? inCost
              : Math.round((Math.max(0, currentStock) * currentCost + inQty * inCost) / totalStock);

          await conn.query(
            `UPDATE products SET current_stock = current_stock + ?, cost_price = ? WHERE id = ?`,
            [inQty, newHpp, item.product_id]
          );

          // Record stock movement
          const smId = `sm-${Date.now()}-${item.product_id}`;
          await conn.query(
            `INSERT INTO stock_movements (id, product_id, movement_type, quantity, cost_at_time, reference_id, reason, performed_by)
             VALUES (?, ?, 'IN_PURCHASE', ?, ?, ?, ?, ?)`,
            [
              smId,
              item.product_id,
              inQty,
              inCost,
              invoice_number,
              `Penerimaan Pembelian ${invoice_number} (${supplier_name})`,
              created_by,
            ]
          );
        }
      }
    }

    // Insert PENDING Double Entry GL Journals
    const creditAccount = payment_method === 'CASH' ? '1-101' : payment_method === 'BANK' ? '1-102' : '2-101';
    const desc = `Pembelian Barang Dagang ${invoice_number} (${supplier_name || 'Pemasok'})`;

    await conn.query(
      `INSERT INTO general_ledger 
       (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'PURCHASE', ?, '1-104', ?, 0, ?, 'PENDING', ?)`,
      [`gl-${purchaseId}-dr`, invoice_number, purchaseId, total_amount, desc, created_by]
    );

    await conn.query(
      `INSERT INTO general_ledger 
       (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'PURCHASE', ?, ?, 0, ?, ?, 'PENDING', ?)`,
      [`gl-${purchaseId}-cr`, invoice_number, purchaseId, creditAccount, total_amount, desc, created_by]
    );

    await conn.commit();
    res.json({ id: purchaseId, status: 'PENDING', message: 'Pembelian berhasil dicatat ke MySQL' });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// POST Expense
app.post('/api/expenses', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const {
      invoice_number,
      payment_method,
      total_amount,
      receipt_image_url,
      expense_category,
      notes,
      created_by,
      status,
      approved_by,
      approved_at,
    } = req.body;

    const expenseId = req.body.id || `tx-exp-${Date.now()}`;
    const finalStatus = status === 'APPROVED' ? 'APPROVED' : 'PENDING';
    const finalApprovedBy = finalStatus === 'APPROVED' ? approved_by || created_by : null;
    const finalApprovedAt = finalStatus === 'APPROVED' ? approved_at || new Date().toISOString() : null;

    await conn.query(
      `INSERT INTO purchases_and_expenses 
       (id, transaction_type, invoice_number, payment_method, total_amount, status, receipt_image_url, expense_category, notes, created_by, approved_by, approved_at)
       VALUES (?, 'EXPENSE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        expenseId,
        invoice_number,
        payment_method,
        total_amount,
        finalStatus,
        receipt_image_url,
        expense_category,
        notes || null,
        created_by,
        finalApprovedBy,
        finalApprovedAt,
      ]
    );

    const creditAccount = payment_method === 'BANK' ? '1-102' : '1-101';
    const desc = `Beban Operasional: ${expense_category} (${notes || 'Pengeluaran Kas Laci'})`;

    await conn.query(
      `INSERT INTO general_ledger 
       (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'EXPENSE', ?, '5-103', ?, 0, ?, ?, ?)`,
      [`gl-${expenseId}-dr`, invoice_number, expenseId, total_amount, desc, finalStatus, created_by]
    );

    await conn.query(
      `INSERT INTO general_ledger 
       (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'EXPENSE', ?, ?, 0, ?, ?, ?, ?)`,
      [`gl-${expenseId}-cr`, invoice_number, expenseId, creditAccount, total_amount, desc, finalStatus, created_by]
    );

    await conn.commit();
    res.json({ id: expenseId, status: finalStatus, message: 'Beban operasional berhasil dicatat ke MySQL' });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// POST Approve Transaction
app.post('/api/transactions/:id/approve', async (req, res) => {
  const { approver_id } = req.body;
  const txId = req.params.id;
  try {
    await pool.query(
      `UPDATE purchases_and_expenses 
       SET status = 'APPROVED', approved_by = ?, approved_at = NOW() 
       WHERE id = ?`,
      [approver_id, txId]
    );
    await pool.query(
      `UPDATE general_ledger SET status = 'APPROVED' WHERE source_document_id = ?`,
      [txId]
    );
    res.json({ success: true, message: 'Transaksi berhasil disetujui (APPROVED)' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST Reject Transaction (with stock rollback)
app.post('/api/transactions/:id/reject', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { approver_id, reason, approver_name } = req.body;
    const txId = req.params.id;

    // Fetch transaction
    const [txs]: any = await conn.query('SELECT * FROM purchases_and_expenses WHERE id = ?', [txId]);
    if (txs.length === 0) throw new Error('Transaksi tidak ditemukan');
    const tx = txs[0];

    await conn.query(
      `UPDATE purchases_and_expenses 
       SET status = 'REJECTED', approved_by = ?, approved_at = NOW(), rejected_reason = ? 
       WHERE id = ?`,
      [approver_id, reason, txId]
    );

    await conn.query(
      `UPDATE general_ledger SET status = 'REJECTED' WHERE source_document_id = ?`,
      [txId]
    );

    // Rollback stock if purchase
    if (tx.transaction_type === 'PURCHASE') {
      const [items]: any = await conn.query('SELECT * FROM purchase_items WHERE purchase_id = ?', [txId]);
      for (const item of items) {
        await conn.query(
          `UPDATE products SET current_stock = GREATEST(0, current_stock - ?) WHERE id = ?`,
          [item.quantity, item.product_id]
        );

        await conn.query(
          `INSERT INTO stock_movements (id, product_id, movement_type, quantity, cost_at_time, reference_id, reason, performed_by)
           VALUES (?, ?, 'ADJUSTMENT', ?, ?, ?, ?, ?)`,
          [
            `sm-rb-${Date.now()}-${item.product_id}`,
            item.product_id,
            -item.quantity,
            item.unit_cost,
            tx.invoice_number,
            `ROLLBACK PEMBELIAN REJECTED: ${reason}`,
            approver_id,
          ]
        );
      }
    }

    await conn.commit();
    res.json({ success: true, message: 'Transaksi ditolak dan stok berhasil di-rollback' });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// 6. SALES (POS)
app.get('/api/sales', async (req, res) => {
  try {
    const [sales]: any = await pool.query(
      `SELECT s.*, u.name AS cashier_name 
       FROM sales s 
       LEFT JOIN users u ON s.cashier_id = u.id 
       ORDER BY s.created_at DESC;`
    );

    for (const sale of sales) {
      const [items]: any = await pool.query(
        `SELECT si.*, p.name AS product_name 
         FROM sale_items si 
         LEFT JOIN products p ON si.product_id = p.id 
         WHERE si.sale_id = ?`,
        [sale.id]
      );
      sale.items = items;
    }

    res.json(sales);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const {
      id: clientId,
      receiptNumber: clientReceipt,
      items,
      paymentMethod,
      paidAmount,
      user,
      customerName,
      customerPhone,
      customerAddress,
      dueDate,
      notes,
    } = req.body;

    const getUnitPrice = (curr: any) => Number(curr.customUnitPrice ?? curr.product.selling_price) || 0;
    const subtotal = items.reduce((acc: number, curr: any) => acc + getUnitPrice(curr) * curr.quantity, 0);
    const totalCogs = items.reduce((acc: number, curr: any) => acc + (Number(curr.product.cost_price) || 0) * curr.quantity, 0);
    const grandTotal = subtotal;
    const isCredit = paymentMethod === 'CREDIT';
    const paymentStatus = isCredit || (Number(paidAmount) || 0) < grandTotal ? 'UNPAID' : 'PAID';
    const change = isCredit ? 0 : Math.max(0, (Number(paidAmount) || 0) - grandTotal);
    const receiptNumber = clientReceipt || `TRX-${Date.now().toString().slice(-8)}`;
    const saleId = clientId || `sale-${Date.now()}`;

    // Insert sale
    await conn.query(
      `INSERT INTO sales 
       (id, receipt_number, payment_method, payment_status, subtotal_amount, discount_amount, grand_total, paid_amount, change_amount, total_cogs, cashier_id, customer_name, customer_phone, customer_address, due_date, notes)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        saleId,
        receiptNumber,
        paymentMethod,
        paymentStatus,
        subtotal,
        grandTotal,
        isCredit ? 0 : paidAmount,
        change,
        totalCogs,
        user.id,
        customerName || null,
        customerPhone || null,
        customerAddress || null,
        dueDate || null,
        notes || null,
      ]
    );

    // Insert sale items & deduct stock
    for (const i of items) {
      const unitPrice = getUnitPrice(i);
      const saleItemId = `si-${Date.now()}-${i.product.id}`;
      await conn.query(
        `INSERT INTO sale_items (id, sale_id, product_id, quantity, unit_price, unit_cogs, subtotal)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          saleItemId,
          saleId,
          i.product.id,
          i.quantity,
          unitPrice,
          i.product.cost_price,
          unitPrice * i.quantity,
        ]
      );

      await conn.query(`UPDATE products SET current_stock = GREATEST(0, current_stock - ?) WHERE id = ?`, [
        i.quantity,
        i.product.id,
      ]);

      await conn.query(
        `INSERT INTO stock_movements (id, product_id, movement_type, quantity, cost_at_time, reference_id, reason, performed_by)
         VALUES (?, ?, 'OUT_SALE', ?, ?, ?, ?, ?)`,
        [
          `sm-sale-${Date.now()}-${i.product.id}`,
          i.product.id,
          -i.quantity,
          i.product.cost_price,
          receiptNumber,
          `Penjualan / Tagihan #${receiptNumber}`,
          user.id,
        ]
      );
    }

    // Auto-journal sale (Debit 1-103 Piutang Usaha for CREDIT, 1-101/1-102 otherwise)
    const debitAccount = isCredit ? '1-103' : paymentMethod === 'CASH' ? '1-101' : '1-102';
    const desc = `Tagihan Penjualan #${receiptNumber} (${paymentMethod})`;

    await conn.query(
      `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'SALE', ?, ?, ?, 0, ?, 'APPROVED', ?)`,
      [`gl-${saleId}-dr-cash`, receiptNumber, saleId, debitAccount, grandTotal, desc, user.id]
    );

    // Credit Pendapatan Penjualan
    await conn.query(
      `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'SALE', ?, '4-101', 0, ?, ?, 'APPROVED', ?)`,
      [`gl-${saleId}-cr-rev`, receiptNumber, saleId, grandTotal, desc, user.id]
    );

    // Debit HPP
    await conn.query(
      `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'SALE', ?, '5-101', ?, 0, ?, 'APPROVED', ?)`,
      [`gl-${saleId}-dr-cogs`, receiptNumber, saleId, totalCogs, `HPP Penjualan POS #${receiptNumber}`, user.id]
    );

    // Credit Persediaan
    await conn.query(
      `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'SALE', ?, '1-104', 0, ?, ?, 'APPROVED', ?)`,
      [
        `gl-${saleId}-cr-inv`,
        receiptNumber,
        saleId,
        totalCogs,
        `Pengurangan Persediaan Penjualan #${receiptNumber}`,
        user.id,
      ]
    );

    await conn.commit();
    res.json({
      id: saleId,
      receipt_number: receiptNumber,
      payment_method: paymentMethod,
      grand_total: grandTotal,
      paid_amount: paidAmount,
      change_amount: change,
      cashier_id: user.id,
      cashier_name: user.name,
      items: items.map((i: any) => ({
        product_name: i.product.name,
        quantity: i.quantity,
        subtotal: i.product.selling_price * i.quantity,
      })),
      created_at: new Date().toISOString(),
    });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// 7. ATTENDANCES
app.get('/api/attendances', async (req, res) => {
  try {
    const [attendances]: any = await pool.query(
      `SELECT a.*, u.name AS user_name, s.shift_name 
       FROM attendances a
       LEFT JOIN users u ON a.user_id = u.id
       LEFT JOIN shifts s ON a.shift_id = s.id
       ORDER BY a.created_at DESC;`
    );
    res.json(attendances);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attendances/clock-in', async (req, res) => {
  try {
    const { id, user, shift, photoUrl, status, lateMinutes, calculatedWage } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const timeNow = new Date().toTimeString().split(' ')[0];
    const attId = id || `att-${Date.now()}`;

    await pool.query(
      `INSERT INTO attendances 
       (id, user_id, shift_id, date, clock_in_time, status, late_minutes, calculated_wage, photo_in_url, is_paid)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [attId, user.id, shift.id, today, timeNow, status, lateMinutes, calculatedWage, photoUrl]
    );

    res.json({
      id: attId,
      user_id: user.id,
      user_name: user.name,
      shift_id: shift.id,
      shift_name: shift.shift_name,
      date: today,
      clock_in_time: timeNow,
      status,
      late_minutes: lateMinutes,
      calculated_wage: calculatedWage,
      photo_in_url: photoUrl,
      is_paid: false,
      created_at: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attendances/clock-out', async (req, res) => {
  try {
    const { attendanceId, photoOutUrl } = req.body;
    const timeNow = new Date().toTimeString().split(' ')[0];

    await pool.query(
      `UPDATE attendances SET clock_out_time = ?, photo_out_url = ? WHERE id = ?`,
      [timeNow, photoOutUrl, attendanceId]
    );
    res.json({ success: true, clock_out_time: timeNow });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8. GENERAL LEDGER
app.get('/api/journals', async (req, res) => {
  try {
    const [journals]: any = await pool.query(
      `SELECT gl.*, coa.name AS account_name 
       FROM general_ledger gl 
       LEFT JOIN chart_of_accounts coa ON gl.account_code = coa.code 
       ORDER BY gl.transaction_date DESC, gl.id DESC;`
    );
    res.json(journals);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 9. DELIVERY ORDERS & COMPLAINTS
app.get('/api/delivery-orders', async (req, res) => {
  try {
    const [dos]: any = await pool.query('SELECT * FROM delivery_orders ORDER BY created_at DESC;');
    const [complaints]: any = await pool.query('SELECT * FROM delivery_complaints ORDER BY reported_at DESC;');
    const mapped = dos.map((d: any) => ({
      ...d,
      is_standalone: Boolean(d.is_standalone),
      items: JSON.parse(d.items_json || '[]'),
      complaints: complaints.filter((c: any) => c.do_number === d.do_number),
    }));
    res.json(mapped);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/delivery-orders', async (req, res) => {
  try {
    const d = req.body;
    await pool.query(
      `INSERT INTO delivery_orders (id, do_number, sale_id, sale_receipt_number, customer_name, customer_phone, shipping_address, driver_name, vehicle_number, delivery_date, status, is_standalone, revision_count, revised_at, return_notes, items_json, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       customer_name=VALUES(customer_name), customer_phone=VALUES(customer_phone), shipping_address=VALUES(shipping_address),
       driver_name=VALUES(driver_name), vehicle_number=VALUES(vehicle_number), delivery_date=VALUES(delivery_date),
       status=VALUES(status), revision_count=VALUES(revision_count), revised_at=VALUES(revised_at), return_notes=VALUES(return_notes), items_json=VALUES(items_json), notes=VALUES(notes)`,
      [
        d.id, d.do_number, d.sale_id || null, d.sale_receipt_number || '-', d.customer_name,
        d.customer_phone || '-', d.shipping_address, d.driver_name || '-', d.vehicle_number || '-',
        d.delivery_date, d.status || 'SHIPPED', d.is_standalone ? 1 : 0, d.revision_count || 0,
        d.revised_at || null, d.return_notes || null, JSON.stringify(d.items || []), d.notes || null,
      ]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/delivery-orders/:doNumber/deliver', async (req, res) => {
  try {
    const { doNumber } = req.params;
    const { delivery_photo_url, delivered_at, delivered_by } = req.body;
    await pool.query(
      `UPDATE delivery_orders SET status='DELIVERED', delivery_photo_url=?, delivered_at=?, delivered_by=? WHERE do_number=?`,
      [delivery_photo_url, delivered_at, delivered_by, doNumber]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/delivery-orders/:doNumber/complaints', async (req, res) => {
  try {
    const c = req.body;
    await pool.query(
      `INSERT INTO delivery_complaints (id, do_number, issue_type, item_name, qty_affected, description, photo_url, reported_by, reported_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN')`,
      [c.id, req.params.doNumber, c.issue_type, c.item_name, c.qty_affected || 1, c.description, c.photo_url || null, c.reported_by, c.reported_at]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/resolve', async (req, res) => {
  try {
    const { id } = req.params;
    const { loss_amount, resolution_note, resolved_by, resolved_at, do_number, item_name } = req.body;
    const loss = Number(loss_amount) || 0;
    await pool.query(
      `UPDATE delivery_complaints SET status='RESOLVED', loss_amount=?, resolution_note=?, resolved_by=?, resolved_at=? WHERE id=?`,
      [loss, resolution_note || '', resolved_by, resolved_at, id]
    );
    if (loss > 0) {
      const [rows]: any = await pool.query('SELECT do_number, item_name FROM delivery_complaints WHERE id=?', [id]);
      const doNum = do_number || rows?.[0]?.do_number || '-';
      const itemNm = item_name || rows?.[0]?.item_name || 'Retur/Selisih';
      const ref = `CMP-${Date.now().toString().slice(-6)}`;
      const [userRows]: any = await pool.query('SELECT id FROM users WHERE name=? OR id=? LIMIT 1', [resolved_by, resolved_by]);
      const createdById = userRows?.[0]?.id || 'usr-acc-1';
      await pool.query(
        `INSERT INTO general_ledger
         (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
         VALUES (?, ?, NOW(), 'ADJUSTMENT', ?, '5-104', ?, 0, ?, 'APPROVED', ?)
         ON DUPLICATE KEY UPDATE id=id`,
        [`gl-cmp-${id}-dr`, ref, id, loss, `Beban Kerusakan/Selisih Keluhan ${doNum} (${itemNm})`, createdById]
      );
      await pool.query(
        `INSERT INTO general_ledger
         (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
         VALUES (?, ?, NOW(), 'ADJUSTMENT', ?, '1-104', 0, ?, ?, 'APPROVED', ?)
         ON DUPLICATE KEY UPDATE id=id`,
        [`gl-cmp-${id}-cr`, ref, id, loss, `Penyesuaian Persediaan Keluhan ${doNum}`, createdById]
      );
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 10. KITCHEN ORDERS (Pesanan Dapur MBG)
app.get('/api/kitchen-orders', async (req, res) => {
  try {
    const [rows]: any = await pool.query('SELECT * FROM kitchen_orders ORDER BY created_at DESC;');
    res.json(
      rows.map((r: any) => ({
        ...r,
        total_estimated_cost: Number(r.total_estimated_cost || 0),
        total_selling_amount: Number(r.total_selling_amount || 0),
        items: JSON.parse(r.items_json || '[]'),
      }))
    );
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/kitchen-orders', async (req, res) => {
  try {
    const k = req.body;
    await pool.query(
      `INSERT INTO kitchen_orders (id, order_number, kitchen_name, kitchen_phone, kitchen_address, week_label, delivery_target_date, items_json, total_estimated_cost, total_selling_amount, status, rejection_reason, linked_do_number, linked_invoice_number, notes, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         kitchen_name=VALUES(kitchen_name),
         kitchen_phone=VALUES(kitchen_phone),
         kitchen_address=VALUES(kitchen_address),
         week_label=VALUES(week_label),
         delivery_target_date=VALUES(delivery_target_date),
         items_json=VALUES(items_json),
         total_estimated_cost=VALUES(total_estimated_cost),
         total_selling_amount=VALUES(total_selling_amount),
         status=VALUES(status),
         rejection_reason=VALUES(rejection_reason),
         linked_do_number=VALUES(linked_do_number),
         linked_invoice_number=VALUES(linked_invoice_number),
         notes=VALUES(notes)`,
      [
        k.id, k.order_number, k.kitchen_name, k.kitchen_phone || '-', k.kitchen_address, k.week_label,
        k.delivery_target_date, JSON.stringify(k.items || []), k.total_estimated_cost || 0, k.total_selling_amount || 0,
        k.status || 'REQUESTED', k.rejection_reason || null, k.linked_do_number || null, k.linked_invoice_number || null, k.notes || null,
        k.created_by, k.created_at,
      ]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 11. PAYROLL SLIPS & OWNER APPROVAL
app.get('/api/payroll-slips', async (req, res) => {
  try {
    const [rows]: any = await pool.query('SELECT * FROM payroll_slips ORDER BY payment_date DESC;');
    res.json(
      rows.map((r: any) => ({
        ...r,
        base_wages: Number(r.base_wages || 0),
        deductions: Number(r.deductions || 0),
        net_payout: Number(r.net_payout || 0),
        attendance_ids: JSON.parse(r.attendance_ids_json || '[]'),
      }))
    );
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/payroll-slips', async (req, res) => {
  try {
    const s = req.body;
    await pool.query(
      `INSERT INTO payroll_slips (id, period, user_id, user_name, role, total_days_worked, total_late_days, total_late_minutes, base_wages, deductions, net_payout, payment_date, attendance_ids_json, approval_status, owner_note, approved_by, approved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE base_wages=VALUES(base_wages), deductions=VALUES(deductions), net_payout=VALUES(net_payout), approval_status=VALUES(approval_status), owner_note=VALUES(owner_note), approved_by=VALUES(approved_by), approved_at=VALUES(approved_at)`,
      [
        s.id, s.period, s.user_id, s.user_name, s.role, s.total_days_worked || 0,
        s.total_late_days || 0, s.total_late_minutes || 0, s.base_wages || 0, s.deductions || 0,
        s.net_payout || 0, s.payment_date, JSON.stringify(s.attendance_ids || []),
        s.approval_status || 'PENDING_OWNER', s.owner_note || null, s.approved_by || null, s.approved_at || null,
      ]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/sales/:id/settle', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const saleId = req.params.id;
    const { paymentMethod, userId } = req.body || {};

    const [saleRows]: any = await conn.query(
      `SELECT id, receipt_number, customer_name, grand_total, payment_status FROM sales WHERE id=?`,
      [saleId]
    );
    if (saleRows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Sale not found' });
    }
    const sale = saleRows[0];

    await conn.query(
      `UPDATE sales SET payment_status='PAID', paid_amount=grand_total, change_amount=0 WHERE id=?`,
      [saleId]
    );

    const [existingGl]: any = await conn.query(`SELECT id FROM general_ledger WHERE id=?`, [`gl-rcv-${saleId}-dr`]);
    if (existingGl.length === 0 && Number(sale.grand_total) > 0) {
      const cashAccount = paymentMethod === 'CASH' ? '1-101' : '1-102';
      const payRef = `RCV-${Date.now().toString().slice(-6)}`;
      await conn.query(
        `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
         VALUES (?, ?, NOW(), 'SALE', ?, ?, ?, 0, ?, 'APPROVED', ?)`,
        [
          `gl-rcv-${saleId}-dr`,
          payRef,
          saleId,
          cashAccount,
          Number(sale.grand_total),
          `Pelunasan Piutang ${sale.customer_name || 'Dapur MBG'} (#${sale.receipt_number})`,
          userId || 'usr-accountant-1',
        ]
      );
      await conn.query(
        `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
         VALUES (?, ?, NOW(), 'SALE', ?, '1-103', 0, ?, ?, 'APPROVED', ?)`,
        [
          `gl-rcv-${saleId}-cr`,
          payRef,
          saleId,
          Number(sale.grand_total),
          `Pelunasan Piutang ${sale.customer_name || 'Dapur MBG'} (#${sale.receipt_number})`,
          userId || 'usr-accountant-1',
        ]
      );
    }

    await conn.commit();
    res.json({ success: true });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/sales/:id/unpay', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const saleId = req.params.id;
    await conn.query(
      `UPDATE sales SET payment_status='UNPAID', paid_amount=0, change_amount=0 WHERE id=?`,
      [saleId]
    );
    await conn.query(
      `DELETE FROM general_ledger WHERE id IN (?, ?)`,
      [`gl-rcv-${saleId}-dr`, `gl-rcv-${saleId}-cr`]
    );
    await conn.commit();
    res.json({ success: true });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.put('/api/sales/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const saleId = req.params.id;
    const { items, subtotal_amount, grand_total, total_cogs, customer_name, customer_phone, customer_address, due_date, notes } = req.body;

    await conn.query(
      `UPDATE sales SET subtotal_amount=?, grand_total=?, total_cogs=?, customer_name=?, customer_phone=?, customer_address=?, due_date=?, notes=? WHERE id=?`,
      [subtotal_amount, grand_total, total_cogs, customer_name || null, customer_phone || null, customer_address || null, due_date || null, notes || null, saleId]
    );

    if (Array.isArray(items)) {
      await conn.query(`DELETE FROM sale_items WHERE sale_id=?`, [saleId]);
      for (const it of items) {
        await conn.query(
          `INSERT INTO sale_items (id, sale_id, product_id, quantity, unit_price, unit_cogs, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [it.id || `si-${Date.now()}-${it.product_id}`, saleId, it.product_id, it.quantity, it.unit_price, it.unit_cogs || 0, it.subtotal]
        );
      }
    }

    await conn.commit();
    res.json({ success: true });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/sales/:id/lock', async (req, res) => {
  try {
    const locked = req.body?.is_invoice_locked ? 1 : 0;
    await pool.query(`UPDATE sales SET is_invoice_locked=? WHERE id=?`, [locked, req.params.id]);
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/purchases/:id/pay', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const purchaseId = req.params.id;
    const { paymentAmount, userId, invoiceNumber, supplierName } = req.body;
    const paidAt = new Date().toISOString();

    await conn.query(`UPDATE purchases_and_expenses SET is_paid=1, paid_at=? WHERE id=?`, [paidAt, purchaseId]);

    const [existingGl]: any = await conn.query(`SELECT id FROM general_ledger WHERE id=?`, [`gl-pay-${purchaseId}-dr`]);
    if (existingGl.length === 0) {
      const payRef = `PAY-DEBT-${Date.now().toString().slice(-6)}`;
      await conn.query(
        `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
         VALUES (?, ?, NOW(), 'PURCHASE', ?, '2-101', ?, 0, ?, 'APPROVED', ?)`,
        [`gl-pay-${purchaseId}-dr`, payRef, purchaseId, paymentAmount, `Pelunasan Utang Pemasok Faktur #${invoiceNumber} (${supplierName || ''})`, userId]
      );
      await conn.query(
        `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
         VALUES (?, ?, NOW(), 'PURCHASE', ?, '1-102', 0, ?, ?, 'APPROVED', ?)`,
        [`gl-pay-${purchaseId}-cr`, payRef, purchaseId, paymentAmount, `Transfer Bank Pelunasan Utang #${invoiceNumber}`, userId]
      );
    }

    await conn.commit();
    res.json({ success: true });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/stock-adjustments', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { productId, productName, quantity, costPrice, reason, userId, userName } = req.body;
    const lossAmount = Number(quantity) * Number(costPrice);
    const adjRef = `ADJ-${Date.now().toString().slice(-6)}`;

    await conn.query(`UPDATE products SET current_stock = GREATEST(0, current_stock - ?) WHERE id=?`, [quantity, productId]);
    await conn.query(
      `INSERT INTO stock_movements (id, product_id, movement_type, quantity, cost_at_time, reference_id, reason, performed_by)
       VALUES (?, ?, 'OUT_DAMAGED', ?, ?, ?, ?, ?)`,
      [`sm-adj-${Date.now()}`, productId, -Math.abs(quantity), costPrice, adjRef, reason, userId || 'usr-admin-1']
    );
    await conn.query(
      `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'ADJUSTMENT', ?, '5-104', ?, 0, ?, 'APPROVED', ?)`,
      [`gl-adj-${Date.now()}-dr`, adjRef, productId, lossAmount, `Beban Barang Rusak/Selisih: ${productName} (${reason})`, userId]
    );
    await conn.query(
      `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
       VALUES (?, ?, NOW(), 'ADJUSTMENT', ?, '1-104', 0, ?, ?, 'APPROVED', ?)`,
      [`gl-adj-${Date.now()}-cr`, adjRef, productId, lossAmount, `Pengurangan Persediaan Barang Rusak: ${productName}`, userId]
    );

    await conn.commit();
    res.json({ success: true });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

app.post('/api/payroll/generate', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { attendanceIds, payRef, totalPaid, period, accountantId } = req.body;
    if (Array.isArray(attendanceIds) && attendanceIds.length > 0) {
      await conn.query(
        `UPDATE attendances SET is_paid=1, payroll_reference_id=? WHERE id IN (?)`,
        [payRef, attendanceIds]
      );
    }
    if (totalPaid > 0) {
      await conn.query(
        `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
         VALUES (?, ?, NOW(), 'PAYROLL', ?, '5-102', ?, 0, ?, 'APPROVED', ?)`,
        [`gl-${payRef}-dr`, payRef, payRef, totalPaid, `Beban Gaji Karyawan Periode ${period}`, accountantId]
      );
      await conn.query(
        `INSERT INTO general_ledger (id, transaction_number, transaction_date, source_document_type, source_document_id, account_code, debit, credit, description, status, created_by)
         VALUES (?, ?, NOW(), 'PAYROLL', ?, '1-102', 0, ?, ?, 'APPROVED', ?)`,
        [`gl-${payRef}-cr`, payRef, payRef, totalPaid, `Transfer Bank Gaji Karyawan (${period})`, accountantId]
      );
    }
    await conn.commit();
    res.json({ success: true });
  } catch (err: any) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// 12. APP SETTINGS (Payroll Disbursement Day, etc.)
app.get('/api/settings', async (req, res) => {
  try {
    const [rows]: any = await pool.query('SELECT setting_key, setting_value FROM app_settings;');
    const settings: Record<string, string> = {};
    for (const r of rows) {
      settings[r.setting_key] = r.setting_value;
    }
    res.json(settings);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings', async (req, res) => {
  try {
    const { key, value } = req.body;
    await pool.query(
      `INSERT INTO app_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)`,
      [key, String(value)]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/delivery-complaints/:id/admin-followup', async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_note } = req.body;
    await pool.query(
      `UPDATE delivery_complaints SET resolution_note=? WHERE id=? AND status='OPEN'`,
      [admin_note || '', id]
    );
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// START SERVER
app.listen(port, () => {
  console.log(`[SIMAK Backend API] Berjalan pada http://localhost:${port}`);
  console.log(`[SIMAK Backend API] Terhubung ke MySQL Database: '${process.env.DB_NAME || 'SIMAK'}'`);
});
