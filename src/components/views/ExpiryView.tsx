import React from 'react';
import { useApp } from '../../context/AppContext';
import { Clock } from 'lucide-react';
import type { Product } from '../../types';
import { formatMoney } from '../../services/printer';

export const ExpiryView: React.FC = () => {
  const { db, updateDB, addAuditLog, showToast, hasPerm } = useApp();

  const productsWithExpiry = db.products
    .filter(p => Boolean(p.expiry))
    .sort((a, b) => a.expiry.localeCompare(b.expiry));

  const handleApplyDiscount = (p: Product, pct: number) => {
    if (!hasPerm('productos_editar')) {
      showToast('No tenés permisos para modificar precios.', 'error');
      return;
    }
    const newPrice = Math.max(p.cost, +(p.price * (1 - pct / 100)).toFixed(2));
    updateDB(prev => ({
      ...prev,
      products: prev.products.map(item =>
        item.id === p.id ? { ...item, price: newPrice, pendingSign: true } : item
      )
    }));
    addAuditLog(
      'Precio de liquidación por vencimiento',
      `${p.name} rebajado un ${pct}%: ${formatMoney(newPrice)}`
    );
    showToast(`Precio de liquidación aplicado a ${p.name}`, 'success');
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Clock className="w-6 h-6 text-amber-500" />
            Alertas de Vencimiento & Liquidación
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Control de caducidad para evitar pérdidas con descuentos de liquidación rápida.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {productsWithExpiry.length === 0 ? (
          <div className="col-span-full enterprise-card p-12 text-center text-slate-400 text-sm">
            No hay productos con fecha de vencimiento registrada.
          </div>
        ) : (
          productsWithExpiry.map(p => {
            const expDate = new Date(p.expiry);
            const now = new Date();
            const diffDays = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 3600 * 24));
            const isExpired = diffDays <= 0;
            const isUrgent = diffDays > 0 && diffDays <= 5;

            return (
              <div
                key={p.id}
                className={`enterprise-card p-5 flex flex-col justify-between border-2 ${
                  isExpired
                    ? 'border-rose-500/40 bg-rose-50/10'
                    : isUrgent
                    ? 'border-amber-500/40 bg-amber-50/10'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        isExpired
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                          : isUrgent
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {isExpired
                        ? 'VENCIDO'
                        : isUrgent
                        ? `VENCE EN ${diffDays} DÍAS`
                        : `Vence en ${diffDays} días`}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{p.expiry}</span>
                  </div>

                  <h3 className="font-extrabold text-slate-900 dark:text-white text-sm mb-1">
                    {p.name}
                  </h3>
                  <div className="text-xs text-slate-400">
                    Stock: {p.stock} {p.weighable ? 'Kg' : 'u.'} • Rubro: {p.dept}
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-lg font-black font-mono text-blue-600 dark:text-blue-400">
                      {formatMoney(p.price)}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      Costo: {formatMoney(p.cost)}
                    </span>
                  </div>
                </div>

                {/* Acciones de Liquidación Rápida */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-4 space-y-2">
                  <span className="text-[10px] uppercase font-bold text-slate-400">
                    Rebajar para liquidar:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {[20, 30, 50].map(pct => (
                      <button
                        key={pct}
                        onClick={() => handleApplyDiscount(p, pct)}
                        className="flex-1 py-1 px-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-700 dark:text-amber-300 font-bold text-xs border border-amber-200 dark:border-amber-800 transition"
                      >
                        -{pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
