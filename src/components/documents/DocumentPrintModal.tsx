import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { Sale, DeliveryOrder, User } from '../../types/accounting';
import { mockDatabaseService } from '../../services/mockDatabaseService';
import { apiClient } from '../../services/apiClient';
import { PrintableInvoice, PrintableDeliveryOrder } from './PrintableTemplates';

interface DocumentPrintModalProps {
  type: 'INVOICE' | 'DELIVERY_ORDER';
  sale?: Sale | null;
  deliveryOrder?: DeliveryOrder | null;
  onClose: () => void;
}

export const DocumentPrintModal: React.FC<DocumentPrintModalProps> = ({
  type,
  sale,
  deliveryOrder,
  onClose,
}) => {
  const [users, setUsers] = useState<User[]>(() => mockDatabaseService.getUsers());

  useEffect(() => {
    apiClient
      .getUsers()
      .then((dbUsers) => {
        if (Array.isArray(dbUsers) && dbUsers.length > 0) {
          setUsers(dbUsers);
        }
      })
      .catch(() => {});
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const printableDocument = (
    <>
      {type === 'INVOICE' && sale && <PrintableInvoice sale={sale} users={users} />}
      {type === 'DELIVERY_ORDER' && deliveryOrder && (
        <PrintableDeliveryOrder deliveryOrder={deliveryOrder} users={users} />
      )}
    </>
  );

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* Screen Preview Modal (rendered at body root so it is never clipped by layout headers) */}
      <div className="fixed inset-0 z-[9999] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 print:hidden">
        <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
          {/* Top Control Bar */}
          <div className="shrink-0 p-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white text-slate-900 font-black flex items-center justify-center text-xs shrink-0">
                PDF
              </div>
              <div>
                <h3 className="text-sm font-bold tracking-tight">
                  {type === 'INVOICE'
                    ? `Faktur Penjualan (Invoice) • ${sale?.receipt_number || ''}`
                    : `Surat Jalan (DO) • ${deliveryOrder?.do_number || ''}`}
                </h3>
                <p className="text-[11px] text-slate-300">
                  Pratinjau Dokumen Resmi PT. Surya Cerah Semesta (A4)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 rounded-lg bg-lime-400 hover:bg-lime-500 text-lime-950 font-bold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak / Simpan PDF (A4)</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pratinjau"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* A4 Paper Preview Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-slate-100">
            <div className="a4-paper-preview bg-white border border-slate-300 shadow-sm p-6 sm:p-10 mx-auto max-w-[820px]">
              {printableDocument}
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Print Portal (rendered directly in body for clean A4 PDF output) */}
      <div id="print-sheet-portal">{printableDocument}</div>
    </>,
    document.body
  );
};
