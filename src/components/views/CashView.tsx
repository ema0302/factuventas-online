import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Wallet, ArrowDownRight, ArrowUpRight, ShieldAlert, CheckCircle2, History } from 'lucide-react';
import { CASH_BILLS } from '../../config/constants';
import { formatMoney } from '../../services/printer';

export const CashView: React.FC = () => {
  const { db, updateDB, addAuditLog, currentUser, hasPerm, showToast } = useApp();

  // Movimiento manual state
  const [movType, setMovType] = useState<'INGRESO' | 'EGRESO'>('EGRESO');
  const [movAmount, setMovAmount] = useState('');
  const [movReason, setMovReason] = useState('');

  // Arqueo ciego state
  const [billCounts, setBillCounts] = useState<Record<number, number>>({
    20000: 0,
    10000: 0,
    2000: 0,
    1000: 0
  });
  const [coinsAndSmall, setCoinsAndSmall] = useState('');
  const [closeResult, setCloseResult] = useState<{
    theoretical: number;
    counted: number;
    diff: number;
    date: string;
  } | null>(null);

  const handleAddMovement = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(movAmount);
    if (!amount || amount <= 0 || !movReason.trim()) {
      showToast('Completá el monto y el motivo del movimiento.', 'warning');
      return;
    }

    const newMov = {
      id: `cm-${Date.now()}`,
      date: new Date().toISOString(),
      type: movType,
      amount,
      reason: movReason.trim(),
      user: currentUser?.name || 'Cajero'
    };

    updateDB(prev => ({
      ...prev,
      cashMovements: [newMov, ...(prev.cashMovements || [])]
    }));

    addAuditLog(`Movimiento de caja (${movType})`, `${formatMoney(amount)} · ${movReason}`);
    setMovAmount('');
    setMovReason('');
    showToast('Movimiento registrado en caja', 'success');
  };

  // Cálculo de total contado en arqueo
  const totalCounted =
    Object.entries(billCounts).reduce((acc, [bill, count]) => acc + Number(bill) * count, 0) +
    (parseFloat(coinsAndSmall) || 0);

  const handlePerformBlindClose = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasPerm('corte_ciego')) {
      showToast('No tenés permisos para realizar el arqueo de caja.', 'error');
      return;
    }

    // Calcular teórico de efectivo:
    // Ventas en EFECTIVO + INGRESOS manuales - EGRESOS manuales
    const cashSales = db.sales.reduce((acc, sale) => {
      const cashMethod = sale.paymentMethods.find(m => m.method === 'EFECTIVO');
      return acc + (cashMethod ? cashMethod.amount : 0);
    }, 0);

    const cashIn = db.cashMovements
      .filter(m => m.type === 'INGRESO')
      .reduce((acc, m) => acc + m.amount, 0);

    const cashOut = db.cashMovements
      .filter(m => m.type === 'EGRESO')
      .reduce((acc, m) => acc + m.amount, 0);

    const theoretical = cashSales + cashIn - cashOut;
    const diff = totalCounted - theoretical;

    const result = {
      theoretical,
      counted: totalCounted,
      diff,
      date: new Date().toLocaleString('es-AR')
    };

    setCloseResult(result);
    addAuditLog(
      'Arqueo de caja ciego realizado',
      `Contado: ${formatMoney(totalCounted)} | Teórico: ${formatMoney(theoretical)} | Diferencia: ${formatMoney(diff)}`
    );
    showToast('Arqueo de caja procesado', 'info');
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Wallet className="w-6 h-6 text-emerald-600" />
            Caja, Movimientos y Arqueo Ciego
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Control estricto de dinero físico en turno de caja y auditoría de diferencias.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* PANEL IZQUIERDO: MOVIMIENTOS MANUALES (5 Cols) */}
        <div className="lg:col-span-5 space-y-5">
          <div className="enterprise-card p-5">
            <h3 className="text-sm font-extrabold text-slate-800 dark:text-white mb-4">
              Registrar Movimiento Manual de Efectivo
            </h3>
            <form onSubmit={handleAddMovement} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMovType('INGRESO')}
                  className={`py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    movType === 'INGRESO'
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <ArrowDownRight className="w-4 h-4" /> Ingreso (+ Entra)
                </button>
                <button
                  type="button"
                  onClick={() => setMovType('EGRESO')}
                  className={`py-2 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                    movType === 'EGRESO'
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" /> Egreso (- Sale)
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">Monto ($)</label>
                <input
                  type="number"
                  step="any"
                  value={movAmount}
                  onChange={e => setMovAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">
                  Motivo / Concepto
                </label>
                <input
                  type="text"
                  value={movReason}
                  onChange={e => setMovReason(e.target.value)}
                  placeholder="ej: Pago a repartidor panadería"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white font-bold text-xs rounded-xl transition"
              >
                Confirmar Movimiento
              </button>
            </form>
          </div>

          {/* Historial de Movimientos de Caja */}
          <div className="enterprise-card p-4">
            <h4 className="text-xs font-bold uppercase text-slate-400 mb-3 flex items-center gap-1">
              <History className="w-3.5 h-3.5" /> Últimos Movimientos
            </h4>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
              {db.cashMovements.length === 0 ? (
                <div className="py-4 text-center text-xs text-slate-400">Sin movimientos</div>
              ) : (
                db.cashMovements.slice(0, 10).map(m => (
                  <div key={m.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-800 dark:text-white">{m.reason}</div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(m.date).toLocaleTimeString('es-AR')} • {m.user}
                      </div>
                    </div>
                    <div
                      className={`font-mono font-bold ${
                        m.type === 'INGRESO' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {m.type === 'INGRESO' ? '+' : '-'} {formatMoney(m.amount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* PANEL DERECHO: ARQUEO DE CAJA CIEGO (7 Cols) */}
        <div className="lg:col-span-7 enterprise-card p-5 space-y-5">
          <div>
            <h3 className="text-base font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-500" />
              Arqueo de Caja Ciego
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Contá el dinero físico de la gaveta. El cajero no ve el saldo teórico del sistema hasta completar el arqueo.
            </p>
          </div>

          <form onSubmit={handlePerformBlindClose} className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {CASH_BILLS.map(bill => (
                <div key={bill} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                  <span className="text-xs font-extrabold text-slate-500 font-mono">
                    ${bill.toLocaleString()}
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={billCounts[bill] || ''}
                    onChange={e =>
                      setBillCounts(prev => ({
                        ...prev,
                        [bill]: parseInt(e.target.value, 10) || 0
                      }))
                    }
                    placeholder="Cant."
                    className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold text-sm"
                  />
                  <div className="text-[10px] text-slate-400 font-mono text-center mt-1">
                    = {formatMoney((billCounts[bill] || 0) * bill)}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">
                Monedas y Billetes Menores ($ total acumulado)
              </label>
              <input
                type="number"
                step="any"
                value={coinsAndSmall}
                onChange={e => setCoinsAndSmall(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono font-bold"
              />
            </div>

            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-between">
              <span className="text-xs uppercase font-extrabold text-slate-500">
                Total Dinero Físico Contado:
              </span>
              <span className="text-xl font-mono font-black text-slate-900 dark:text-white">
                {formatMoney(totalCounted)}
              </span>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-amber-600/20 transition flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-5 h-5" />
              Finalizar y Verificar Arqueo Ciego
            </button>
          </form>

          {/* Resultado del Arqueo */}
          {closeResult && (
            <div className="p-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2 text-xs">
              <div className="font-extrabold text-slate-800 dark:text-white text-sm border-b pb-2 flex justify-between">
                <span>Resultado de Cierre de Caja</span>
                <span className="text-slate-400 font-normal">{closeResult.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Dinero contado por cajero:</span>
                <span className="font-mono font-bold">{formatMoney(closeResult.counted)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Teórico calculado por sistema:</span>
                <span className="font-mono font-bold">{formatMoney(closeResult.theoretical)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t">
                <span>Diferencia (Sobrante / Faltante):</span>
                <span
                  className={`font-mono ${
                    closeResult.diff >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {closeResult.diff >= 0 ? `+${formatMoney(closeResult.diff)} (Sobrante)` : `${formatMoney(closeResult.diff)} (Faltante)`}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
