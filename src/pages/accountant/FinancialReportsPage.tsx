import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Filter,
  Download,
  Printer,
} from 'lucide-react';
import { mockDatabaseService } from '../../services/mockDatabaseService';

interface FinancialReportsPageProps {
  initialReport?: 'GJ' | 'GL' | 'PL' | 'BS' | 'CF' | 'SC';
  onNavigate?: (report: 'GJ' | 'GL' | 'PL' | 'BS' | 'CF' | 'SC') => void;
}

export const FinancialReportsPage: React.FC<FinancialReportsPageProps> = ({
  initialReport = 'GJ',
  onNavigate,
}) => {
  const [activeReport, setActiveReport] = useState<'GJ' | 'GL' | 'PL' | 'BS' | 'CF' | 'SC'>(initialReport);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'APPROVED' | 'PENDING'>('APPROVED');
  const [selectedLedgerAccount, setSelectedLedgerAccount] = useState<string>('ALL');

  React.useEffect(() => {
    if (initialReport) {
      setActiveReport(initialReport);
    }
  }, [initialReport]);

  const handleSelectReport = (rep: 'GJ' | 'GL' | 'PL' | 'BS' | 'CF' | 'SC') => {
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

  // Neraca (Balance Sheet)
  const kasTunai = (accountBalances['1-101']?.debit || 0) - (accountBalances['1-101']?.credit || 0);
  const kasBank = (accountBalances['1-102']?.debit || 0) - (accountBalances['1-102']?.credit || 0);
  const piutangUsaha = (accountBalances['1-103']?.debit || 0) - (accountBalances['1-103']?.credit || 0);
  const persediaanBarang = (accountBalances['1-104']?.debit || 0) - (accountBalances['1-104']?.credit || 0);
  const totalAset = kasTunai + kasBank + piutangUsaha + persediaanBarang;

  const utangUsaha = (accountBalances['2-101']?.credit || 0) - (accountBalances['2-101']?.debit || 0);
  const utangGaji = (accountBalances['2-102']?.credit || 0) - (accountBalances['2-102']?.debit || 0);
  const totalKewajiban = utangUsaha + utangGaji;

  const modalPemilik = (accountBalances['3-101']?.credit || 0) - (accountBalances['3-101']?.debit || 0);
  const labaDitahan = (accountBalances['3-102']?.credit || 0) - (accountBalances['3-102']?.debit || 0);
  const privePemilik = (accountBalances['3-103']?.debit || 0) - (accountBalances['3-103']?.credit || 0);
  const totalEkuitas = modalPemilik + labaDitahan - privePemilik + netProfit;
  const totalKewajibanDanEkuitas = totalKewajiban + totalEkuitas;
  const isBalanceSheetBalanced = Math.abs(totalAset - totalKewajibanDanEkuitas) < 1;

  const handleExportExcel = () => {
    const isStockCard = activeReport === 'SC';
    const isBalanceSheet = activeReport === 'BS';
    const rows = isStockCard
      ? [
          ['Tanggal', 'Nama Produk', 'Tipe Mutasi', 'Qty', 'HPP (Rp)', 'Referensi', 'Petugas', 'Keterangan'],
          ...stockMovements.map((m) => [
            m.created_at,
            (m.product_name || '').replace(/"/g, '""'),
            m.movement_type,
            String(m.quantity || 0),
            String(m.cost_at_time || 0),
            m.reference_id,
            m.performed_by,
            (m.reason || '').replace(/"/g, '""'),
          ]),
        ]
      : isBalanceSheet
        ? [
            ['Kelompok', 'Kode Akun', 'Nama Akun', 'Saldo (Rp)'],
            ['ASET', '1-101', 'Kas Laci Kasir', String(kasTunai)],
            ['ASET', '1-102', 'Kas di Bank (BCA/Mandiri)', String(kasBank)],
            ['ASET', '1-103', 'Piutang Usaha', String(piutangUsaha)],
            ['ASET', '1-104', 'Persediaan Barang Dagang', String(persediaanBarang)],
            ['TOTAL ASET', '', '', String(totalAset)],
            ['KEWAJIBAN', '2-101', 'Utang Usaha / Supplier', String(utangUsaha)],
            ['KEWAJIBAN', '2-102', 'Beban Gaji Terutang', String(utangGaji)],
            ['TOTAL KEWAJIBAN', '', '', String(totalKewajiban)],
            ['EKUITAS', '3-101', 'Modal Pemilik', String(modalPemilik)],
            ['EKUITAS', '3-102', 'Laba Ditahan', String(labaDitahan)],
            ['EKUITAS', '3-103', 'Prive (Penarikan Pemilik)', String(-privePemilik)],
            ['EKUITAS', '-', 'Laba Bersih Periode Berjalan', String(netProfit)],
            ['TOTAL EKUITAS', '', '', String(totalEkuitas)],
            ['TOTAL KEWAJIBAN + EKUITAS', '', '', String(totalKewajibanDanEkuitas)],
          ]
        : [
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
    a.download = isStockCard
      ? `Kartu-Stok-SCS-${new Date().toISOString().split('T')[0]}.csv`
      : isBalanceSheet
        ? `Neraca-SCS-${new Date().toISOString().split('T')[0]}.csv`
        : `Laporan-Keuangan-SCS-${new Date().toISOString().split('T')[0]}.csv`;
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

      {/* Urutan Siklus Akuntansi: Jurnal Umum -> Buku Besar -> Laba Rugi -> Neraca -> Arus Kas -> Kartu Stok */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 w-fit text-xs font-semibold">
        {(
          [
            { id: 'GJ', label: '1. Jurnal Umum' },
            { id: 'GL', label: '2. Buku Besar' },
            { id: 'PL', label: '3. Laba Rugi' },
            { id: 'BS', label: '4. Neraca' },
            { id: 'CF', label: '5. Arus Kas' },
            { id: 'SC', label: '6. Kartu Stok' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleSelectReport(tab.id)}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
              activeReport === tab.id
                ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-xs'
                : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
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

      {activeReport === 'BS' && (
        <div className="max-w-5xl mx-auto rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-6 shadow-xs space-y-5">
          <div className="text-center pb-4 border-b border-slate-100 dark:border-zinc-800">
            <h3 className="text-base font-black text-slate-900 dark:text-zinc-100">
              NERACA (LAPORAN POSISI KEUANGAN)
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Posisi per {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })} &bull; Persamaan Dasar: Aset = Kewajiban + Ekuitas
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-mono">
            {/* KIRI: ASET */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/60 p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="pb-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100">
                  <span>ASET (AKTIVA)</span>
                  <span className="text-[11px] font-sans text-slate-400 dark:text-zinc-500">Kode 1-xxx</span>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-sans font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Aset Lancar
                  </div>
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>[1-101] Kas Laci Kasir</span>
                    <span className="tabular-nums font-semibold">Rp {kasTunai.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>[1-102] Kas di Bank (BCA/Mandiri)</span>
                    <span className="tabular-nums font-semibold">Rp {kasBank.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>[1-103] Piutang Usaha</span>
                    <span className="tabular-nums font-semibold">Rp {piutangUsaha.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>[1-104] Persediaan Barang Dagang</span>
                    <span className="tabular-nums font-semibold">Rp {persediaanBarang.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t-2 border-slate-300 dark:border-zinc-700 flex justify-between items-center font-black text-sm text-slate-900 dark:text-zinc-100">
                <span>TOTAL ASET</span>
                <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                  Rp {totalAset.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* KANAN: KEWAJIBAN & EKUITAS */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/60 p-4 flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                {/* Kewajiban */}
                <div className="space-y-2">
                  <div className="pb-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100">
                    <span>KEWAJIBAN (PASIVA)</span>
                    <span className="text-[11px] font-sans text-slate-400 dark:text-zinc-500">Kode 2-xxx</span>
                  </div>
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>[2-101] Utang Usaha / Supplier</span>
                    <span className="tabular-nums font-semibold">Rp {utangUsaha.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>[2-102] Beban Gaji Terutang</span>
                    <span className="tabular-nums font-semibold">Rp {utangGaji.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="pt-1.5 border-t border-slate-200 dark:border-zinc-800 flex justify-between font-bold text-slate-800 dark:text-zinc-200">
                    <span>Subtotal Kewajiban</span>
                    <span className="tabular-nums">Rp {totalKewajiban.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                {/* Ekuitas */}
                <div className="space-y-2">
                  <div className="pb-2 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between font-bold text-sm text-slate-900 dark:text-zinc-100">
                    <span>EKUITAS (MODAL)</span>
                    <span className="text-[11px] font-sans text-slate-400 dark:text-zinc-500">Kode 3-xxx</span>
                  </div>
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>[3-101] Modal Pemilik</span>
                    <span className="tabular-nums font-semibold">Rp {modalPemilik.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>[3-102] Laba Ditahan</span>
                    <span className="tabular-nums font-semibold">Rp {labaDitahan.toLocaleString('id-ID')}</span>
                  </div>
                  {privePemilik !== 0 && (
                    <div className="flex justify-between py-1.5 text-rose-600 dark:text-rose-400">
                      <span>[3-103] Prive (Penarikan Pemilik)</span>
                      <span className="tabular-nums font-semibold">(Rp {privePemilik.toLocaleString('id-ID')})</span>
                    </div>
                  )}
                  <div className="flex justify-between py-1.5 text-slate-700 dark:text-zinc-300">
                    <span>Laba Bersih Periode Berjalan</span>
                    <span className={`tabular-nums font-semibold ${netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      Rp {netProfit.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="pt-1.5 border-t border-slate-200 dark:border-zinc-800 flex justify-between font-bold text-slate-800 dark:text-zinc-200">
                    <span>Subtotal Ekuitas</span>
                    <span className="tabular-nums">Rp {totalEkuitas.toLocaleString('id-ID')}</span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t-2 border-slate-300 dark:border-zinc-700 flex justify-between items-center font-black text-sm text-slate-900 dark:text-zinc-100">
                <span>TOTAL KEWAJIBAN + EKUITAS</span>
                <span className="tabular-nums text-blue-600 dark:text-blue-400">
                  Rp {totalKewajibanDanEkuitas.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          </div>

          {/* Status Keseimbangan Neraca */}
          <div
            className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-sans font-semibold ${
              isBalanceSheetBalanced
                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
            }`}
          >
            <span>
              Status Neraca:{' '}
              <strong>{isBalanceSheetBalanced ? 'SEIMBANG (BALANCED)' : 'SELISIH TERDETEKSI'}</strong>
            </span>
            <span className="font-mono tabular-nums">
              Selisih: Rp {Math.abs(totalAset - totalKewajibanDanEkuitas).toLocaleString('id-ID')}
            </span>
          </div>
        </div>
      )}

      {activeReport === 'GJ' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
              Jurnal Umum (Catatan Transaksi Kronologis)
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
                  <th className="p-3">Akun</th>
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

      {activeReport === 'GL' && (() => {
        const coaList = mockDatabaseService.getCOA();
        const ledgerAccounts = coaList.map((coa) => {
          const entries = filteredJournals.filter((j) => j.account_code === coa.code);
          const totalDebit = entries.reduce((s, e) => s + (Number(e.debit) || 0), 0);
          const totalCredit = entries.reduce((s, e) => s + (Number(e.credit) || 0), 0);
          const endingBalance =
            coa.normal_balance === 'DEBIT' ? totalDebit - totalCredit : totalCredit - totalDebit;
          return { coa, entries, totalDebit, totalCredit, endingBalance };
        });

        const visibleLedgers =
          selectedLedgerAccount === 'ALL'
            ? ledgerAccounts.filter((l) => l.entries.length > 0)
            : ledgerAccounts.filter((l) => l.coa.code === selectedLedgerAccount);

        return (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-400">
                  Buku Besar (Rekap Saldo &amp; Mutasi Per Akun)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Ringkasan posting dari Jurnal Umum yang dikelompokkan per masing-masing akun.
                </p>
              </div>
              <select
                value={selectedLedgerAccount}
                onChange={(e) => setSelectedLedgerAccount(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none"
              >
                <option value="ALL">Semua Akun Aktif ({ledgerAccounts.filter((l) => l.entries.length > 0).length})</option>
                {coaList.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {visibleLedgers.map(({ coa, entries, totalDebit, totalCredit, endingBalance }) => (
              <div
                key={coa.code}
                className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/70 p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100">{coa.name}</h4>
                    <span className="text-[11px] text-slate-500">
                      Kategori: {coa.category} &bull; Saldo Normal: {coa.normal_balance}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                    <span className="text-emerald-700 font-semibold">
                      Debit: Rp {totalDebit.toLocaleString('id-ID')}
                    </span>
                    <span className="text-slate-600 font-semibold">
                      Kredit: Rp {totalCredit.toLocaleString('id-ID')}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold">
                      Saldo Akhir: Rp {endingBalance.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50/50">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-100 text-slate-600 text-[11px] border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Waktu</th>
                        <th className="p-2.5">No. Referensi</th>
                        <th className="p-2.5">Keterangan</th>
                        <th className="p-2.5 text-right">Debit</th>
                        <th className="p-2.5 text-right">Kredit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {entries.map((e) => (
                        <tr key={e.id} className="hover:bg-white">
                          <td className="p-2.5 text-slate-500 whitespace-nowrap">
                            {new Date(e.transaction_date).toLocaleString('id-ID')}
                          </td>
                          <td className="p-2.5 font-bold text-slate-800">{e.transaction_number}</td>
                          <td className="p-2.5 font-sans text-slate-600">{e.description}</td>
                          <td className="p-2.5 text-right text-emerald-700 font-semibold">
                            {e.debit > 0 ? `Rp ${e.debit.toLocaleString('id-ID')}` : '-'}
                          </td>
                          <td className="p-2.5 text-right text-slate-700 font-semibold">
                            {e.credit > 0 ? `Rp ${e.credit.toLocaleString('id-ID')}` : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        );
      })()}

      {false && activeReport === 'GL' && (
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
                        {sm.movement_type === 'IN_PURCHASE'
                          ? 'Masuk (Pembelian)'
                          : sm.movement_type === 'OUT_SALE'
                            ? 'Keluar (Penjualan)'
                            : sm.movement_type === 'OUT_DAMAGED'
                              ? 'Keluar (Rusak)'
                              : 'Penyesuaian'}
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
