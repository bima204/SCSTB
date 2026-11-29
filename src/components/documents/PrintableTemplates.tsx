import React from 'react';
import { Sale, DeliveryOrder } from '../../types/accounting';

const formatTanggalIndonesia = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
};

const formatRupiah = (amount: number): string =>
  `Rp ${Math.round(amount).toLocaleString('id-ID')}`;

interface KopSuratProps {
  title: string;
  subtitle: string;
  metaRows: Array<{ label: string; value: string; bold?: boolean }>;
}

/**
 * Shared monochrome A4 letterhead for official SCS Banjarnegara documents.
 */
const DocumentKopHeader: React.FC<KopSuratProps> = ({ title, subtitle, metaRows }) => (
  <header className="flex flex-col sm:flex-row print:flex-row justify-between items-start gap-4 pb-4 border-b-2 border-black">
    <div className="space-y-1">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 border-2 border-black text-black font-black flex items-center justify-center text-xs tracking-tighter">
          SCS
        </div>
        <div>
          <p className="text-base font-black tracking-wider text-black leading-none">
            SCS BANJARNEGARA
          </p>
          <p className="text-[10px] text-neutral-700 font-medium mt-0.5">
            {subtitle}
          </p>
        </div>
      </div>
      <p className="text-[10px] text-neutral-700 leading-relaxed pt-1">
        Jl. Pemuda No. 45, Banjarnegara, Jawa Tengah 53412
        <br />
        Telp / WhatsApp: 0812-3456-7890
      </p>
    </div>

    <div className="text-left sm:text-right print:text-right space-y-1.5 min-w-[210px]">
      <h1 className="text-xl font-black tracking-wider text-black uppercase leading-none">
        {title}
      </h1>
      <table className="text-[11px] sm:ml-auto print:ml-auto border-collapse">
        <tbody>
          {metaRows.map((row) => (
            <tr key={row.label}>
              <td className="text-neutral-600 pr-2 py-0.5 text-left sm:text-right print:text-right">
                {row.label}
              </td>
              <td className="text-neutral-600 px-1 py-0.5">:</td>
              <td
                className={`py-0.5 text-left sm:text-right print:text-right font-mono ${
                  row.bold ? 'font-bold text-black' : 'text-black'
                }`}
              >
                {row.value}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </header>
);

interface PrintableInvoiceProps {
  sale: Sale;
}

/**
 * Clean, strictly monochrome A4 Invoice (Faktur Penjualan) template.
 */
export const PrintableInvoice: React.FC<PrintableInvoiceProps> = ({ sale }) => {
  const isPaid =
    sale.payment_status === 'PAID' ||
    (sale.paid_amount >= sale.grand_total && sale.payment_method !== 'CREDIT');

  const paymentMethodLabel =
    sale.payment_method === 'CASH'
      ? 'Tunai'
      : sale.payment_method === 'QRIS'
        ? 'QRIS'
        : 'Tempo (Kredit)';

  const remainingBalance = Math.max(0, sale.grand_total - sale.paid_amount);

  const metaRows = [
    { label: 'No. Faktur', value: sale.receipt_number, bold: true },
    { label: 'Tanggal', value: formatTanggalIndonesia(sale.created_at) },
    { label: 'Pembayaran', value: paymentMethodLabel },
    ...(sale.payment_method === 'CREDIT' && sale.due_date
      ? [{ label: 'Jatuh Tempo', value: formatTanggalIndonesia(sale.due_date), bold: true }]
      : []),
  ];

  return (
    <div className="bg-white text-black font-sans text-xs leading-normal space-y-5 max-w-[760px] mx-auto">
      <DocumentKopHeader
        title="FAKTUR PENJUALAN"
        subtitle="Distribusi Sembako, Kebutuhan Pokok & Grosir"
        metaRows={metaRows}
      />

      {/* Customer & Payment Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 border border-black p-3.5">
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
            Ditagihkan Kepada
          </p>
          <p className="text-sm font-bold text-black">
            {sale.customer_name || 'Pelanggan Umum'}
          </p>
          <p className="text-[11px] text-neutral-800">
            {sale.customer_address || 'Banjarnegara'}
          </p>
          <p className="text-[11px] text-neutral-700">
            Telp: {sale.customer_phone || '-'}
          </p>
        </div>

        <div className="flex flex-col justify-between sm:items-end print:items-end space-y-2">
          <div className="text-left sm:text-right print:text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
              Petugas / Kasir
            </p>
            <p className="text-xs font-bold text-black">
              {sale.cashier_name || 'Admin / Kasir'}
            </p>
          </div>

          <div className="border-2 border-black px-3 py-1 inline-block text-[11px] font-black tracking-widest uppercase text-black">
            {isPaid ? 'STATUS: LUNAS' : 'STATUS: BELUM LUNAS (TEMPO)'}
          </div>
        </div>
      </div>

      {/* Items Table */}
      <table className="w-full border-collapse border border-black text-xs">
        <thead>
          <tr className="bg-neutral-100 border-b border-black text-[10px] font-bold uppercase tracking-wider text-black">
            <th className="border-r border-black py-2 px-2.5 text-center w-10">No</th>
            <th className="border-r border-black py-2 px-3 text-left">Nama Barang</th>
            <th className="border-r border-black py-2 px-2.5 text-center w-16">Qty</th>
            <th className="border-r border-black py-2 px-3 text-right w-32">Harga Satuan</th>
            <th className="py-2 px-3 text-right w-36">Jumlah</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map((item, idx) => (
            <tr key={item.id || idx} className="border-b border-neutral-300">
              <td className="border-r border-black py-2 px-2.5 text-center font-mono text-neutral-700">
                {idx + 1}
              </td>
              <td className="border-r border-black py-2 px-3 font-medium text-black">
                {item.product_name}
              </td>
              <td className="border-r border-black py-2 px-2.5 text-center font-bold tabular-nums">
                {item.quantity}
              </td>
              <td className="border-r border-black py-2 px-3 text-right tabular-nums whitespace-nowrap">
                {formatRupiah(item.unit_price)}
              </td>
              <td className="py-2 px-3 text-right font-bold tabular-nums whitespace-nowrap">
                {formatRupiah(item.subtotal)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Payment Instructions & Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-12 print:grid-cols-12 gap-5 items-start">
        <div className="sm:col-span-7 print:col-span-7 border border-neutral-400 p-3 text-[11px] space-y-1">
          <p className="font-bold text-black uppercase text-[10px] tracking-wider">
            Instruksi Pembayaran Transfer
          </p>
          <p className="text-neutral-800">
            Bank BCA: <strong className="font-mono">123-456-7890</strong> a/n <strong>SCS BANJARNEGARA</strong>
            <br />
            Bank Mandiri: <strong className="font-mono">987-654-3210</strong> a/n <strong>SCS BANJARNEGARA</strong>
          </p>
          <p className="text-[10px] text-neutral-600 pt-0.5">
            * Cantumkan No. Faktur ({sale.receipt_number}) pada berita transfer.
          </p>
          {sale.notes && (
            <p className="text-[10px] text-neutral-800 pt-1 border-t border-neutral-300">
              <strong>Catatan:</strong> {sale.notes}
            </p>
          )}
        </div>

        <div className="sm:col-span-5 print:col-span-5 space-y-1.5 text-xs">
          <div className="flex justify-between py-0.5 text-neutral-700">
            <span>Subtotal</span>
            <span className="font-semibold tabular-nums text-black">
              {formatRupiah(sale.subtotal_amount)}
            </span>
          </div>
          {sale.discount_amount > 0 && (
            <div className="flex justify-between py-0.5 text-neutral-700">
              <span>Diskon</span>
              <span className="tabular-nums text-black">
                - {formatRupiah(sale.discount_amount)}
              </span>
            </div>
          )}
          <div className="flex justify-between py-2 border-t-2 border-b-2 border-black text-sm font-black text-black">
            <span>TOTAL TAGIHAN</span>
            <span className="tabular-nums">{formatRupiah(sale.grand_total)}</span>
          </div>
          <div className="flex justify-between py-0.5 text-neutral-700">
            <span>Dibayar</span>
            <span className="font-semibold tabular-nums text-black">
              {formatRupiah(sale.paid_amount)}
            </span>
          </div>
          {sale.change_amount > 0 && (
            <div className="flex justify-between py-0.5 text-neutral-700">
              <span>Kembalian</span>
              <span className="tabular-nums text-black">
                {formatRupiah(sale.change_amount)}
              </span>
            </div>
          )}
          {!isPaid && remainingBalance > 0 && (
            <div className="flex justify-between py-0.5 font-bold text-black">
              <span>Sisa Tagihan</span>
              <span className="tabular-nums">{formatRupiah(remainingBalance)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Signatures */}
      <div className="grid grid-cols-2 gap-12 pt-8 text-center text-xs">
        <div>
          <p className="text-neutral-700 mb-16">Penerima / Pembeli,</p>
          <p className="font-bold text-black border-t border-black pt-1.5 inline-block min-w-[170px]">
            {sale.customer_name || 'Tanda Tangan & Nama Terang'}
          </p>
        </div>
        <div>
          <p className="text-neutral-700 mb-16">Hormat Kami, SCS Banjarnegara</p>
          <p className="font-bold text-black border-t border-black pt-1.5 inline-block min-w-[170px]">
            {sale.cashier_name || 'Admin / Kasir'}
          </p>
        </div>
      </div>
    </div>
  );
};

interface PrintableDeliveryOrderProps {
  deliveryOrder: DeliveryOrder;
}

/**
 * Clean, strictly monochrome A4 Delivery Order (Surat Jalan) template.
 */
export const PrintableDeliveryOrder: React.FC<PrintableDeliveryOrderProps> = ({
  deliveryOrder,
}) => {
  const statusLabel =
    deliveryOrder.status === 'DELIVERED'
      ? 'Diterima'
      : deliveryOrder.status === 'SHIPPED'
        ? 'Dalam Pengiriman'
        : 'Menunggu Pengiriman';

  const totalQty = deliveryOrder.items.reduce((sum, item) => sum + (item.quantity || 0), 0);

  const metaRows = [
    { label: 'No. Surat Jalan', value: deliveryOrder.do_number, bold: true },
    { label: 'Tanggal Kirim', value: formatTanggalIndonesia(deliveryOrder.delivery_date) },
    { label: 'Ref. Faktur', value: deliveryOrder.sale_receipt_number || '-' },
    ...(deliveryOrder.revision_count && deliveryOrder.revision_count > 0
      ? [{ label: 'Status Revisi', value: `Revisi ke-${deliveryOrder.revision_count}`, bold: true }]
      : []),
  ];

  return (
    <div className="bg-white text-black font-sans text-xs leading-normal space-y-5 max-w-[760px] mx-auto">
      <DocumentKopHeader
        title="SURAT JALAN"
        subtitle="Gudang Pusat Distribusi & Logistik Ekspedisi"
        metaRows={metaRows}
      />

      {/* Recipient & Fleet Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-4 border border-black p-3.5">
        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
            Kepada Yth. (Tujuan Pengiriman)
          </p>
          <p className="text-sm font-bold text-black">{deliveryOrder.customer_name}</p>
          <p className="text-[11px] text-neutral-800">{deliveryOrder.shipping_address}</p>
          <p className="text-[11px] text-neutral-700">
            Telp: {deliveryOrder.customer_phone || '-'}
          </p>
        </div>

        <div className="space-y-1 sm:border-l print:border-l sm:border-neutral-300 print:border-neutral-300 sm:pl-4 print:pl-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
            Informasi Armada &amp; Pengiriman
          </p>
          <p className="text-[11px] text-neutral-800">
            Pengemudi / Sopir:{' '}
            <strong className="text-black">{deliveryOrder.driver_name || '-'}</strong>
          </p>
          <p className="text-[11px] text-neutral-800">
            No. Polisi Armada:{' '}
            <strong className="font-mono text-black">{deliveryOrder.vehicle_number || '-'}</strong>
          </p>
          <p className="text-[11px] text-neutral-800">
            Status: <strong className="uppercase text-black">{statusLabel}</strong>
          </p>
        </div>
      </div>

      <p className="text-[11px] text-neutral-800">
        Mohon diterima dengan baik barang-barang di bawah ini sesuai dengan rincian berikut:
      </p>

      {/* Items Table */}
      <table className="w-full border-collapse border border-black text-xs">
        <thead>
          <tr className="bg-neutral-100 border-b border-black text-[10px] font-bold uppercase tracking-wider text-black">
            <th className="border-r border-black py-2 px-2.5 text-center w-10">No</th>
            <th className="border-r border-black py-2 px-3 text-left">Nama Barang / Deskripsi</th>
            <th className="border-r border-black py-2 px-2.5 text-center w-16">Jumlah</th>
            <th className="border-r border-black py-2 px-2.5 text-center w-24">Satuan</th>
            <th className="py-2 px-3 text-left w-44">Keterangan</th>
          </tr>
        </thead>
        <tbody>
          {deliveryOrder.items.map((item, idx) => (
            <tr key={item.product_id || idx} className="border-b border-neutral-300">
              <td className="border-r border-black py-2 px-2.5 text-center font-mono text-neutral-700">
                {idx + 1}
              </td>
              <td className="border-r border-black py-2 px-3 font-semibold text-black">
                {item.product_name}
              </td>
              <td className="border-r border-black py-2 px-2.5 text-center font-black tabular-nums">
                {item.quantity}
              </td>
              <td className="border-r border-black py-2 px-2.5 text-center text-neutral-800">
                {item.unit}
              </td>
              <td className="py-2 px-3 text-[11px] text-neutral-700">
                {item.notes || 'Kondisi baik & lengkap'}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-neutral-50 border-t border-black text-[11px] font-bold text-black">
            <td colSpan={2} className="border-r border-black py-2 px-3 text-right">
              Total ({deliveryOrder.items.length} jenis barang)
            </td>
            <td className="border-r border-black py-2 px-2.5 text-center tabular-nums">
              {totalQty}
            </td>
            <td colSpan={2} className="py-2 px-3 text-neutral-700 font-normal">
              Unit / Kemasan
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Notes & Handover Clause */}
      <div className="border border-neutral-400 p-3 text-[10px] text-neutral-800 space-y-1">
        {deliveryOrder.notes && (
          <p>
            <strong>Catatan Pengiriman:</strong> {deliveryOrder.notes}
          </p>
        )}
        <p>
          <strong>Perhatian:</strong> Barang yang telah diterima dan ditandatangani pada Surat Jalan
          ini dianggap telah diperiksa jumlah dan kondisinya dalam keadaan baik dan lengkap. Klaim
          kekurangan atau kerusakan fisik wajib dicatat pada saat serah terima.
        </p>
      </div>

      {/* 3-Column Signatures */}
      <div className="grid grid-cols-3 gap-6 pt-8 text-center text-xs">
        <div>
          <p className="text-neutral-700 mb-16">Pengirim / Bagian Gudang,</p>
          <p className="font-bold text-black border-t border-black pt-1.5 inline-block min-w-[140px]">
            Admin Gudang
          </p>
        </div>
        <div>
          <p className="text-neutral-700 mb-16">Pengemudi / Sopir,</p>
          <p className="font-bold text-black border-t border-black pt-1.5 inline-block min-w-[140px]">
            {deliveryOrder.driver_name || 'Sopir Ekspedisi'}
          </p>
        </div>
        <div>
          <p className="text-neutral-700 mb-16">Penerima Barang,</p>
          <p className="font-bold text-black border-t border-black pt-1.5 inline-block min-w-[140px]">
            {deliveryOrder.customer_name}
          </p>
        </div>
      </div>
    </div>
  );
};
