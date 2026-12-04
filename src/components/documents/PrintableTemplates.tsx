import React from 'react';
import { Sale, DeliveryOrder } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';

const formatTanggalSlash = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  const dd = String(parsed.getDate()).padStart(2, '0');
  const mm = String(parsed.getMonth() + 1).padStart(2, '0');
  const yyyy = parsed.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const formatTanggalIndonesia = (dateStr?: string): string => {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const formatNumberID = (amount: number): string =>
  Math.round(amount).toLocaleString('id-ID');

interface PrintableInvoiceProps {
  sale: Sale;
}

/**
 * Template Invoice resmi PT. SURYA CERAH SEMESTA sesuai dokumen acuan PDF.
 */
export const PrintableInvoice: React.FC<PrintableInvoiceProps> = ({ sale }) => {
  const isPaid =
    sale.payment_status === 'PAID' ||
    (sale.payment_status !== 'UNPAID' &&
      sale.paid_amount >= sale.grand_total &&
      sale.payment_method !== 'CREDIT');

  const products = mockDatabaseService.getProducts();
  const unitMap = new Map(products.map((p) => [p.id, p.unit]));
  const accountantName =
    mockDatabaseService.getUsers().find((u) => u.role === 'accountant')?.name || 'Karina';

  const customerName = sale.customer_name || 'Pelanggan Umum';
  const orderRef =
    (sale as any).po_number ||
    (sale.notes && /PO[-/\w]+/i.test(sale.notes)
      ? sale.notes.match(/PO[-/\w]+/i)?.[0]
      : '') ||
    '-';

  return (
    <div
      className="bg-white text-black text-[12px] leading-snug space-y-4 max-w-[760px] mx-auto"
      style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
    >
      {/* Kop Surat PT. SURYA CERAH SEMESTA */}
      <header className="flex items-center justify-between gap-4 pb-2">
        <div className="shrink-0">
          <img
            src="/logo scs.png"
            alt="Logo PT. Surya Cerah Semesta"
            className="h-14 w-auto object-contain"
          />
        </div>
        <div className="flex-1 text-center pr-12">
          <p className="text-[13px] font-bold tracking-wide text-black uppercase">
            PT. SURYA CERAH SEMESTA
          </p>
          <p className="text-[11px] text-black leading-tight mt-0.5">
            Jl. Pemuda No. 83, Kutabanjarnegara, Kec. Banjarnegara,
            <br />
            Kab. Banjarnegara, Jawa Tengah, 53471
          </p>
        </div>
      </header>

      {/* Tabel Metadata Kepada & Info Invoice */}
      <table className="w-full border-collapse border border-slate-400 text-[11.5px]">
        <tbody>
          <tr>
            <td
              colSpan={2}
              className="w-[54%] bg-[#dbeafe] border border-slate-400 px-2.5 py-1 font-bold text-black"
            >
              Kepada:
            </td>
            <td className="w-[18%] bg-[#dbeafe] border border-slate-400 px-2 py-1 text-black">
              Tanggal Invoice
            </td>
            <td className="w-[3%] border-y border-slate-400 px-1 py-1 text-center">:</td>
            <td className="w-[25%] border border-l-0 border-slate-400 px-2 py-1 text-black">
              {formatTanggalSlash(sale.created_at)}
            </td>
          </tr>
          <tr>
            <td
              colSpan={2}
              className="border border-slate-400 px-2.5 py-1 text-black font-normal"
            >
              {customerName}
            </td>
            <td className="bg-[#dbeafe] border border-slate-400 px-2 py-1 text-black">
              Nomor Invoice
            </td>
            <td className="border-y border-slate-400 px-1 py-1 text-center">:</td>
            <td className="border border-l-0 border-slate-400 px-2 py-1 text-black">
              {sale.receipt_number}
            </td>
          </tr>
          <tr>
            <td className="w-[7%] bg-[#dbeafe] border border-slate-400 px-2 py-1 font-bold text-black">
              cc:
            </td>
            <td className="border border-slate-400 px-2 py-1 text-black">
              Akuntan {customerName}
            </td>
            <td className="bg-[#dbeafe] border border-slate-400 px-2 py-1 text-black">
              Nomor Pesanan
            </td>
            <td className="border-y border-slate-400 px-1 py-1 text-center">:</td>
            <td className="border border-l-0 border-slate-400 px-2 py-1 text-black">
              {orderRef}
            </td>
          </tr>
          <tr>
            <td colSpan={2} rowSpan={2} className="border border-slate-400 px-2.5 py-1 align-top text-[10.5px] text-slate-700">
              {sale.customer_address || ''}
            </td>
            <td className="bg-[#dbeafe] border border-slate-400 px-2 py-1 text-black">
              Tanggal Kirim
            </td>
            <td className="border-y border-slate-400 px-1 py-1 text-center">:</td>
            <td className="border border-l-0 border-slate-400 px-2 py-1 text-black">
              {formatTanggalSlash(sale.created_at)}
            </td>
          </tr>
          <tr>
            <td className="bg-[#dbeafe] border border-slate-400 px-2 py-1 text-black">
              Status
            </td>
            <td className="border-y border-slate-400 px-1 py-1 text-center">:</td>
            <td
              className={`border border-l-0 border-slate-400 px-2 py-1 font-bold uppercase ${
                isPaid ? 'text-emerald-700' : 'text-[#b91c1c]'
              }`}
            >
              {isPaid ? 'LUNAS' : 'BELUM LUNAS'}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Banner Judul INVOICE */}
      <div className="bg-[#1e3a5f] text-white text-center py-1.5 text-lg tracking-widest uppercase font-normal">
        INVOICE
      </div>

      {/* Rincian Barang */}
      <div>
        <p className="font-bold text-black text-[12px] mb-1">Rincian Barang:</p>
        <table className="w-full border-collapse border border-black text-[11.5px]">
          <thead>
            <tr className="border-b border-black text-black font-normal">
              <th className="border-r border-black py-1 px-2 text-center w-9 font-normal">No</th>
              <th className="border-r border-black py-1 px-2.5 text-center font-normal">Nama Barang</th>
              <th className="border-r border-black py-1 px-2 text-center w-16 font-normal">Jumlah</th>
              <th className="border-r border-black py-1 px-2 text-center w-20 font-normal">Satuan</th>
              <th className="border-r border-black py-1 px-2.5 text-center w-28 font-normal">Harga Satuan</th>
              <th className="py-1 px-2.5 text-center w-36 font-normal">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {sale.items.map((item, idx) => {
              const unit = (item as any).unit || unitMap.get(item.product_id) || 'pcs';
              return (
                <tr key={item.id || idx} className="border-b border-black">
                  <td className="border-r border-black py-1 px-2 text-center">
                    {idx + 1}
                  </td>
                  <td className="border-r border-black py-1 px-2.5 text-left">
                    {item.product_name}
                  </td>
                  <td className="border-r border-black py-1 px-2 text-center tabular-nums">
                    {item.quantity}
                  </td>
                  <td className="border-r border-black py-1 px-2 text-center">
                    {unit}
                  </td>
                  <td className="border-r border-black py-1 px-2.5 tabular-nums">
                    <div className="flex justify-between">
                      <span>Rp</span>
                      <span>{formatNumberID(item.unit_price)}</span>
                    </div>
                  </td>
                  <td className="py-1 px-2.5 tabular-nums">
                    <div className="flex justify-between">
                      <span>Rp</span>
                      <span>{formatNumberID(item.subtotal)}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
            <tr className="border-t border-black font-bold">
              <td colSpan={5} className="border-r border-black py-1.5 px-2 text-center tracking-wide">
                TOTAL
              </td>
              <td className="py-1.5 px-2.5 tabular-nums">
                <div className="flex justify-between">
                  <span>Rp</span>
                  <span>{formatNumberID(sale.grand_total)}</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p className="text-[11px] font-bold text-[#b91c1c] mt-1">
          *Pembayaran dilakukan maksimal satu (1) hari setelah barang diterima
        </p>
      </div>

      {/* Keterangan Bank BRI & Tanda Tangan + Cap */}
      <table className="w-full border-collapse border border-slate-400 text-[11.5px]">
        <tbody>
          <tr>
            <td className="w-[65%] bg-[#1e3a5f] text-white font-bold px-2.5 py-1 border border-slate-400">
              Keterangan
            </td>
            <td className="w-[35%] text-center px-2.5 py-1 border border-slate-400 text-black">
              Hormat kami,
            </td>
          </tr>
          <tr>
            <td
              rowSpan={2}
              className="border border-slate-400 px-2.5 py-2 align-top text-black leading-relaxed"
            >
              <p>Pembayaran via</p>
              <p className="mt-3 font-normal">Bank BRI</p>
              <p>Atas nama PT Surya Cerah Semesta</p>
              <p>0004-01-002303-56-1</p>
              <p>NPWP 20.870.347.0-529.000</p>
            </td>
            <td className="border border-slate-400 py-3 px-2 text-center align-middle">
              <img
                src="/cap.png"
                alt="Cap PT. Surya Cerah Semesta"
                className="h-16 w-auto mx-auto object-contain"
              />
            </td>
          </tr>
          <tr>
            <td className="border border-slate-400 py-1.5 px-2 text-center text-black leading-snug">
              <p className="font-normal">{accountantName}</p>
              <p>Bagian Keuangan</p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
};

interface PrintableDeliveryOrderProps {
  deliveryOrder: DeliveryOrder;
}

/**
 * Template Formulir Pengiriman Barang (Surat Jalan) resmi PT. SURYA CERAH SEMESTA sesuai dokumen acuan PDF.
 */
export const PrintableDeliveryOrder: React.FC<PrintableDeliveryOrderProps> = ({
  deliveryOrder,
}) => {
  return (
    <div className="bg-white text-black font-sans text-[11px] leading-snug space-y-4 max-w-[760px] mx-auto">
      {/* Header Kop */}
      <header className="flex items-start justify-between gap-4 pb-1">
        <div className="flex items-start gap-3">
          <img
            src="/logo scs.png"
            alt="Logo PT. Surya Cerah Semesta"
            className="h-14 w-auto object-contain shrink-0 mt-0.5"
          />
          <div>
            <p className="text-[15px] font-bold tracking-tight text-[#1e293b] leading-tight uppercase">
              PT. SURYA CERAH
              <br />
              SEMESTA
            </p>
            <p className="text-[10px] text-slate-600 leading-snug mt-1">
              Jl. Pemuda No. 83, Kutabanjarnegara,
              <br />
              Kec. Banjarnegara, Kab. Banjarnegara, Jawa
              <br />
              Tengah, 53471
            </p>
          </div>
        </div>

        <div className="text-right">
          <h1 className="text-[15px] font-bold tracking-wide text-[#1e293b] uppercase leading-tight">
            FORMULIR PENGIRIMAN
            <br />
            BARANG
          </h1>
        </div>
      </header>

      {/* Tabel Metadata Pengiriman */}
      <table className="w-full border-collapse border border-slate-300 text-[11px]">
        <tbody>
          <tr>
            <td className="w-[15%] bg-slate-50 border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 uppercase">
              NO
            </td>
            <td className="w-[33%] border border-slate-300 px-2.5 py-1.5 font-bold text-black">
              {deliveryOrder.do_number}
            </td>
            <td className="w-[14%] bg-slate-50 border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 uppercase">
              TUJUAN
            </td>
            <td className="w-[38%] border border-slate-300 px-2.5 py-1.5 font-bold text-black">
              {deliveryOrder.customer_name}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-50 border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 uppercase">
              GUDANG
            </td>
            <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-black">
              SCS-BNA
            </td>
            <td className="bg-slate-50 border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 uppercase">
              NOPOL
            </td>
            <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-black">
              {deliveryOrder.vehicle_number || '-'}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-50 border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 uppercase">
              TOTAL ITEM
            </td>
            <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-black">
              {deliveryOrder.items.length}
            </td>
            <td className="bg-slate-50 border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 uppercase">
              DRIVER
            </td>
            <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-black">
              {deliveryOrder.driver_name || 'Sodik'}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-50 border border-slate-300 px-2.5 py-1.5"></td>
            <td className="border border-slate-300 px-2.5 py-1.5"></td>
            <td className="bg-slate-50 border border-slate-300 px-2.5 py-1.5 font-semibold text-slate-700 uppercase">
              NO HP
            </td>
            <td className="border border-slate-300 px-2.5 py-1.5 font-bold text-black">
              {deliveryOrder.customer_phone || '-'}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Tabel Barang Sesuai Formulir Pengiriman Barang */}
      <table className="w-full border-collapse border border-slate-400 text-[11px]">
        <thead>
          <tr className="bg-[#eef2f6] text-[#1e293b] font-bold uppercase text-[10px]">
            <th rowSpan={2} className="border border-slate-400 py-1.5 px-2 text-center w-10">
              NO
            </th>
            <th rowSpan={2} className="border border-slate-400 py-1.5 px-3 text-center">
              NAMA BARANG
            </th>
            <th colSpan={2} className="border border-slate-400 py-1 px-2 text-center">
              JUMLAH
            </th>
            <th colSpan={2} className="border border-slate-400 py-1 px-2 text-center">
              KETERANGAN
            </th>
          </tr>
          <tr className="bg-[#eef2f6] text-[#1e293b] font-bold uppercase text-[10px]">
            <th className="border border-slate-400 py-1 px-2 text-center w-20">BARANG</th>
            <th className="border border-slate-400 py-1 px-2 text-center w-20">SATUAN</th>
            <th className="border border-slate-400 py-1 px-2 text-center w-20">SESUAI</th>
            <th className="border border-slate-400 py-1 px-2 text-center w-24 leading-tight">
              TIDAK
              <br />
              SESUAI
            </th>
          </tr>
        </thead>
        <tbody>
          {deliveryOrder.items.map((item, idx) => (
            <tr key={item.product_id || idx} className="border-b border-slate-300">
              <td className="border border-slate-300 py-1.5 px-2 text-center font-bold text-slate-800">
                {idx + 1}
              </td>
              <td className="border border-slate-300 py-1.5 px-2.5 text-left text-black">
                {item.product_name}
              </td>
              <td className="border border-slate-300 py-1.5 px-2 text-right font-bold tabular-nums text-black">
                {item.quantity}
              </td>
              <td className="border border-slate-300 py-1.5 px-2 text-center text-slate-800">
                {item.unit}
              </td>
              <td className="border border-slate-300 py-1.5 px-2"></td>
              <td className="border border-slate-300 py-1.5 px-2"></td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Catatan / Returan apabila ada */}
      {(deliveryOrder.return_notes || deliveryOrder.notes) && (
        <div className="border border-slate-300 px-3 py-2 text-[10.5px] text-slate-800 space-y-0.5">
          {deliveryOrder.notes && (
            <p>
              <strong>Catatan Pengiriman:</strong> {deliveryOrder.notes}
            </p>
          )}
          {deliveryOrder.return_notes && (
            <p className="text-[#b91c1c]">
              <strong>Catatan Returan / Tidak Sesuai:</strong> {deliveryOrder.return_notes}
            </p>
          )}
        </div>
      )}

      {/* Tanggal & Tabel Tanda Tangan 3 Kolom + Cap */}
      <div className="space-y-1.5 pt-2 break-inside-avoid print:break-inside-avoid">
        <p className="text-right font-bold text-[11px] text-black">
          Banjarnegara, {formatTanggalIndonesia(deliveryOrder.delivery_date)}
        </p>
        <table className="w-full border-collapse border border-slate-400 text-[11px]">
          <thead>
            <tr className="bg-[#eef2f6] text-[#1e293b] font-bold">
              <th className="border border-slate-400 py-1.5 px-2 text-center w-1/3">
                SCS • PT. SURYA CERAH SEMESTA
              </th>
              <th className="border border-slate-400 py-1.5 px-2 text-center w-1/3">
                Driver
              </th>
              <th className="border border-slate-400 py-1.5 px-2 text-center w-1/3">
                Penerima
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-400 py-4 px-3 text-center align-bottom h-28">
                <img
                  src="/cap.png"
                  alt="Cap PT. Surya Cerah Semesta"
                  className="h-12 w-auto mx-auto mb-2 object-contain"
                />
                <p className="font-bold underline text-black">Diki</p>
                <p className="text-[10px] text-slate-700">Sie. Admin Gudang PT. SCS</p>
              </td>
              <td className="border border-slate-400 py-4 px-3 text-center align-bottom h-28">
                <p className="text-slate-700">
                  ( {deliveryOrder.driver_name || '........................................'} )
                </p>
              </td>
              <td className="border border-slate-400 py-4 px-3 text-center align-bottom h-28">
                <p className="text-slate-700">
                  ( ........................................ )
                </p>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Footer Resmi */}
      <div className="pt-2 text-[10px] text-slate-500 flex justify-between border-t border-slate-200">
        <span>PT. SURYA CERAH SEMESTA — Formulir Pengiriman Barang</span>
        <span>{deliveryOrder.do_number}</span>
      </div>
    </div>
  );
};
