import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Filter,
  Download,
  Printer,
} from 'lucide-react';
import { mockDatabaseService } from '../../services/mockDatabaseService';

interface FinancialReportsPageProps {
  initialReport?: 'GL' | 'PL' | 'CF' | 'SC';
  onNavigate?: (report: 'GL' | 'PL' | 'CF' | 'SC') => void;
}

export const FinancialReportsPage: React.FC<FinancialReportsPageProps> = ({
  initialReport = 'PL',
  onNavigate,
}) => {
  const [activeReport, setActiveReport] = useState<'GL' | 'PL' | 'CF' | 'SC'>(initialReport);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPROVED' | 'PENDING'>('APPROVED');

  React.useEffect(() => {
    if (initialReport) {
      setActiveReport(initialReport);
    }
  }, [initialReport]);

  const handleSelectReport = (rep: 'GL' | 'PL' | 'CF' | 'SC') => {
    setActiveReport(rep);
    if (onNavigate) {
      onNavigate(rep);
    }
  };

  const journals = mockDatabaseService.getJournals();
  const stockMovements = mockDatabaseService.getStockMovements();

  const filteredJournals = journals.filter((j) => {
    if (statusFilter === 'ALL') return true;
    return j.status === statusFilter;
  });

  const accountBalances: Record<string, { debit: number; credit: number; balance: number }> = {};
  for (const j of filteredJournals) {
    if (!accountBalances[j.account_code]) {
      accountBalances[j.account_code] = { debit: 0, credit: 0, balance: 0 };
    }
    accountBalances[j.account_code].debit += j.debit;
    accountBalances[j.account_code].credit += j.credit;
  }

  const totalRevenue = accountBalances['4-101'] ? accountBalances['4-101'].credit : 0;
  const cogs = accountBalances['5-101'] ? accountBalances['5-101'].debit : 0;
  const grossProfit = totalRevenue - cogs;

  const payrollExpense = accountBalances['5-102'] ? accountBalances['5-102'].debit : 0;
  const operationalExpense = accountBalances['5-103'] ? accountBalances['5-103'].debit : 0;
  const damagedStockExpense = accountBalances['5-104'] ? accountBalances['5-104'].debit : 0;
  const totalExpenses = payrollExpense + operationalExpense + damagedStockExpense;
  const netProfit = grossProfit - totalExpenses;

  const cashIn =
    (accountBalances['1-101']?.debit || 0) + (accountBalances['1-102']?.debit || 0);
  const cashOut =
    (accountBalances['1-101']?.credit || 0) + (accountBalances['1-102']?.credit || 0);
  const netCashFlow = cashIn - cashOut;

  const handleExportExcel = () => {
    const rows = [
      ['Tanggal', 'No. Transaksi', 'Kode Akun', 'Nama Akun', 'Keterangan', 'Debit (Rp)', 'Kredit (Rp)', 'Status'],
      ...filteredJournals.map((j) => [
        j.transaction_date,
        j.transaction_number,
        j.account_code,
        j.account_name || '',
        (j.description || '').replace(/"/g, '""'),
        String(j.debit || 0),
        String(j.credit || 0),
        j.status,
      ]),
    ];
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan-Keuangan-SCS-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 text-slate-800 dark:text-zinc-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-zinc-700 dark:text-zinc-300" />
            Laporan Keuangan &amp; Akuntansi Standar (Double-Entry)
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Buku Besar Terintegrasi, Laba Rugi Real-Time, Arus Kas Kasir/Bank, dan Kartu Mutasi Stok.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor Excel (CSV)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1 font-semibold">
            <Filter className="w-3.5 h-3.5" />
            Status:
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-3 py-1.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-800 dark:text-zinc-200 font-medium shadow-2xs focus:outline-none focus:border-zinc-900"
          >
            <option value="APPROVED">Hanya APPROVED (Posting Resmi)</option>
            <option value="ALL">Semua (Termasuk PENDING)</option>
            <option value="PENDING">Khusus PENDING (Estimasi)</option>
          </select>
        </div>
      </div>

      {activeReport === 'PL' && (
        <div className="max-w-4xl mx-auto rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6 shadow-xs space-y-5">
          <div className="text-center pb-4 border-b border-slate-100 dark:border-zinc-800">
            <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">LAPORAN LABA RUGI KOMPREHENSIF</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Periode Berjalan (Real-Time Auto-Journaling)</p>
          </div>

          <div className="space-y-4 text-xs font-mono">
            <div>
              <div className="flex justify-between items-center py-2 text-slate-800 dark:text-zinc-200 font-bold text-sm border-b border-slate-100 dark:border-zinc-800">
                <span>1. PENDAPATAN OPERASIONAL</span>
                <span className="text-emerald-600 dark:text-emerald-400">Rp {totalRevenue.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between py-1.5 px-3 text-slate-500 dark:text-zinc-400">
                <span>[4-101] Pendapatan Penjualan Toko (POS)</span>
                <span>Rp {totalRevenue.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center py-2 text-slate-800 dark:text-zinc-200 font-bold border-b border-slate-100 dark:border-zinc-800">
                <span>2. BEBAN POKOK PENJUALAN (HPP)</span>
                <span className="text-rose-600 dark:text-rose-400">(Rp {cogs.toLocaleString('id-ID')})</span>
              </div>
              <div className="flex justify-between py-1.5 px-3 text-slate-500 dark:text-zinc-400">
                <span>[5-101] Beban Pokok Penjualan (Moving Average)</span>
                <span>Rp {cogs.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex justify-between items-center font-bold text-sm">
              <span className="text-slate-800 dark:text-zinc-200">LABA KOTOR (GROSS PROFIT):</span>
              <span className={grossProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                Rp {grossProfit.toLocaleString('id-ID')}
              </span>
            </div>

            <div>
              <div className="flex justify-between items-center py-2 text-slate-800 dark:text-zinc-200 font-bold border-b border-slate-100 dark:border-zinc-800">
                <span>3. BEBAN OPERASIONAL &amp; LAINNYA</span>
                <span className="text-rose-600 dark:text-rose-400">(Rp {totalExpenses.toLocaleString('id-ID')})</span>
              </div>
              <div className="flex justify-between py-1.5 px-3 text-slate-500 dark:text-zinc-400">
                <span>[5-102] Beban Gaji &amp; Upah Karyawan</span>
                <span>Rp {payrollExpense.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between py-1.5 px-3 text-slate-500 dark:text-zinc-400">
                <span>[5-103] Beban Operasional Toko (Kas Kecil)</span>
                <span>Rp {operationalExpense.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between py-1.5 px-3 text-slate-500 dark:text-zinc-400">
                <span>[5-104] Beban Selisih Stok &amp; Kerusakan</span>
                <span>Rp {damagedStockExpense.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex justify-between items-center font-bold text-base">
              <span className="text-zinc-900 dark:text-zinc-100">LABA BERSIH BERJALAN (NET PROFIT):</span>
              <span className={netProfit >= 0 ? 'text-zinc-900 dark:text-zinc-100 font-bold tabular-nums' : 'text-rose-600 dark:text-rose-400 font-bold tabular-nums'}>
                Rp {netProfit.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>
      )}

      {activeReport === 'GL' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Jurnal Umum &amp; Buku Besar (Double-Entry General Ledger)
            </h3>
            <span className="text-xs text-slate-500 font-mono font-bold">
              Total {filteredJournals.length} Baris Jurnal
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-[11px] border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="p-3">Waktu Transaksi</th>
                  <th className="p-3">No. Referensi</th>
                  <th className="p-3">Kode COA</th>
                  <th className="p-3">Nama Akun</th>
                  <th className="p-3">Uraian / Deskripsi</th>
                  <th className="p-3 text-right">Debit (Rp)</th>
                  <th className="p-3 text-right">Kredit (Rp)</th>
                  <th className="p-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {filteredJournals.map((j) => (
                  <tr key={j.id} className="hover:bg-white dark:hover:bg-zinc-900/50 transition-colors">
                    <td className="p-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                      {new Date(j.transaction_date).toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-slate-800 dark:text-zinc-200 font-bold">{j.transaction_number}</td>
                    <td className="p-3 text-zinc-900 dark:text-zinc-100 font-semibold">{j.account_code}</td>
                    <td className="p-3 text-slate-800 dark:text-zinc-300 font-sans font-semibold">{j.account_name}</td>
                    <td className="p-3 text-slate-500 dark:text-zinc-400 font-sans truncate max-w-xs">{j.description}</td>
                    <td className="p-3 text-right text-emerald-600 dark:text-emerald-300 font-bold">
                      {j.debit > 0 ? `Rp ${j.debit.toLocaleString('id-ID')}` : '-'}
                    </td>
                    <td className="p-3 text-right text-slate-700 dark:text-zinc-300 font-bold">
                      {j.credit > 0 ? `Rp ${j.credit.toLocaleString('id-ID')}` : '-'}
                    </td>
                    <td className="p-3 text-center">
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                          j.status === 'APPROVED'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300'
                            : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300'
                        }`}
                      >
                        {j.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReport === 'CF' && (
        <div className="max-w-4xl mx-auto rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6 shadow-xs space-y-5">
          <div className="text-center pb-4 border-b border-slate-100 dark:border-zinc-800">
            <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">LAPORAN ARUS KAS (CASH FLOW STATEMENT)</h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Kas Laci Kasir (1-101) &amp; Rekening Bank (1-102)</p>
          </div>

          <div className="space-y-4 text-xs font-mono">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex justify-between items-center">
              <span className="text-slate-700 dark:text-zinc-300">Total Arus Kas Masuk (Penerimaan Penjualan &amp; Modal):</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">Rp {cashIn.toLocaleString('id-ID')}</span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 flex justify-between items-center">
              <span className="text-slate-700 dark:text-zinc-300">Total Arus Kas Keluar (Beban &amp; Pengeluaran):</span>
              <span className="text-rose-600 dark:text-rose-400 font-bold">(Rp {cashOut.toLocaleString('id-ID')})</span>
            </div>

            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex justify-between items-center font-bold text-base">
              <span className="text-zinc-900 dark:text-zinc-100">SALDO ARUS KAS BERSIH (NET CASH):</span>
              <span className={netCashFlow >= 0 ? 'text-zinc-900 dark:text-zinc-100 font-bold tabular-nums' : 'text-rose-600 dark:text-rose-400 font-bold tabular-nums'}>
                Rp {netCashFlow.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>
      )}

      {activeReport === 'SC' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Kartu Mutasi Stok Real-Time (Stock Card)
            </h3>
            <span className="text-xs text-slate-500 font-mono font-bold">
              Total {stockMovements.length} Mutasi
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-100 dark:bg-zinc-900 text-slate-600 dark:text-zinc-400 text-[11px] border-b border-slate-200 dark:border-zinc-800">
                <tr>
                  <th className="p-3">Waktu</th>
                  <th className="p-3">Produk</th>
                  <th className="p-3">Tipe Mutasi</th>
                  <th className="p-3 text-center">Qty Mutasi</th>
                  <th className="p-3 text-right">Biaya Satuan (HPP)</th>
                  <th className="p-3">No. Referensi</th>
                  <th className="p-3">Keterangan</th>
                  <th className="p-3">Petugas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {stockMovements.map((sm) => (
                  <tr key={sm.id} className="hover:bg-white dark:hover:bg-zinc-900/50 transition-colors">
                    <td className="p-3 text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                      {new Date(sm.created_at).toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-slate-800 dark:text-zinc-100 font-bold font-sans">{sm.product_name}</td>
                    <td className="p-3">
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                          sm.movement_type === 'IN_PURCHASE'
                            ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200'
                            : sm.movement_type === 'OUT_SALE'
                            ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700'
                            : 'bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200'
                        }`}
                      >
                        {sm.movement_type}
                      </span>
                    </td>
                    <td
                      className={`p-3 text-center font-black ${
                        sm.quantity > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {sm.quantity > 0 ? `+${sm.quantity}` : sm.quantity}
                    </td>
                    <td className="p-3 text-right text-slate-700 dark:text-zinc-300 font-bold">
                      Rp {sm.cost_at_time.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-slate-500 dark:text-zinc-400">{sm.reference_id}</td>
                    <td className="p-3 text-slate-600 dark:text-zinc-400 font-sans">{sm.reason}</td>
                    <td className="p-3 text-slate-800 dark:text-zinc-300 font-sans font-semibold">{sm.performed_by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
