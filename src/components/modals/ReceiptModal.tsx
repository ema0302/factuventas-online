import React, { useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { Printer, CheckCircle2, Check } from 'lucide-react';
import QRCode from 'qrcode';
import type { Sale } from '../../types';
import { printThermalReceipt, formatMoney } from '../../services/printer';

export const ReceiptModal: React.FC = () => {
  const { modals, closeModal, db } = useApp();
  const isOpen = Boolean(modals.receipt?.isOpen);
  const sale: Sale | undefined = modals.receipt?.data;

  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (isOpen && sale?.arca?.qrUrl && qrCanvasRef.current) {
      QRCode.toCanvas(qrCanvasRef.current, sale.arca.qrUrl, { width: 140, margin: 1 }, err => {
        if (err) console.error(err);
      });
    }
  }, [isOpen, sale]);

  if (!sale) return null;

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('receipt')}
      title={`Ticket #${sale.ticketNumber} Emitido`}
      icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        {/* Vista Previa del Ticket Térmico en Pantalla */}
        <div className="bg-white text-black p-4 rounded-xl border border-slate-300 font-mono text-xs shadow-inner space-y-3">
          <div className="text-center">
            <h4 className="font-extrabold text-sm">{db.settings.commerceName}</h4>
            <p className="text-[10px] text-slate-500">{db.settings.category}</p>
            <p className="text-[10px] text-slate-500">CUIT: {db.settings.cuit} • PV: {String(db.settings.ptoVta).padStart(4, '0')}</p>
          </div>

          <div className="border-t border-b border-dashed border-slate-400 py-1.5 text-[11px]">
            <div>Ticket #{sale.ticketNumber}</div>
            <div>Fecha: {new Date(sale.date).toLocaleString('es-AR')}</div>
            <div>Cajero: {sale.cashierName}</div>
            {sale.customerName && <div>Cliente: {sale.customerName}</div>}
          </div>

          {/* Items */}
          <div className="space-y-1">
            {sale.items.map((item, idx) => (
              <div key={idx} className="flex justify-between items-start text-[11px]">
                <div className="flex-1 pr-2">
                  <span>{item.qty}x {item.name}</span>
                  {item.discount > 0 && <span className="block text-[10px] text-slate-500">(-{formatMoney(item.discount)})</span>}
                </div>
                <span className="font-bold">{formatMoney(item.subtotal)}</span>
              </div>
            ))}
          </div>

          {/* Totales */}
          <div className="border-t border-dashed border-slate-400 pt-2 space-y-1">
            {sale.discount > 0 && (
              <>
                <div className="flex justify-between text-[11px]">
                  <span>Subtotal:</span>
                  <span>{formatMoney(sale.subtotal)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>Descuentos:</span>
                  <span>-{formatMoney(sale.discount)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between text-sm font-black pt-1">
              <span>TOTAL:</span>
              <span>{formatMoney(sale.total)}</span>
            </div>
          </div>

          {/* Pagos */}
          <div className="border-t border-dashed border-slate-400 pt-1 text-[10px] space-y-0.5">
            {sale.paymentMethods.map((pm, idx) => (
              <div key={idx} className="flex justify-between">
                <span>{pm.method}:</span>
                <span>{formatMoney(pm.amount)}</span>
              </div>
            ))}
            {sale.change > 0 && (
              <div className="flex justify-between font-bold">
                <span>Vuelto:</span>
                <span>{formatMoney(sale.change)}</span>
              </div>
            )}
          </div>

          {/* ARCA QR o Aviso No Fiscal */}
          <div className="text-center pt-2 border-t border-dashed border-slate-400">
            {sale.arca?.cae ? (
              <div className="space-y-1">
                <canvas ref={qrCanvasRef} className="mx-auto" />
                <p className="font-bold text-[10px]">{sale.arca.tipoComprobante}</p>
                <p className="text-[10px]">CAE: {sale.arca.cae}</p>
                <p className="text-[10px]">Vto: {sale.arca.caeVto}</p>
              </div>
            ) : (
              <p className="text-[10px] text-slate-500 font-bold">*** COMPROBANTE NO FISCAL ***</p>
            )}
            <p className="text-[10px] text-slate-500 mt-2">¡Muchas gracias por su compra!</p>
          </div>
        </div>

        {/* Acciones de Impresión y Cierre */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => printThermalReceipt(sale, db.settings)}
            className="py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Imprimir Ticket
          </button>

          <button
            type="button"
            onClick={() => closeModal('receipt')}
            className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-500/20 transition flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" /> Listo (Cerrar)
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};
