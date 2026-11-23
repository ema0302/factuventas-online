import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Users, Plus, DollarSign, History, Phone } from 'lucide-react';
import type { Customer } from '../../types';
import { formatMoney } from '../../services/printer';

export const CustomersView: React.FC = () => {
  const { db, openModal, hasPerm } = useApp();
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(db.customers[0] || null);

  const customerMovements = db.ccMovements.filter(
    m => m.customerId === selectedCustomer?.id
  );

  const totalOutstanding = db.customers.reduce((acc, c) => acc + (c.balance || 0), 0);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            Cuenta Corriente & Clientes ("Fiado")
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Total adeudado en la calle: <span className="font-bold text-rose-600 font-mono">{formatMoney(totalOutstanding)}</span>
          </p>
        </div>

        {hasPerm('clientes_cc') && (
          <button
            onClick={() => openModal('customer')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            Nuevo Cliente
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Padrón de Clientes (5 Cols) */}
        <div className="lg:col-span-5 enterprise-card p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase text-slate-400">Listado de Clientes</h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[500px] overflow-y-auto pr-1">
            {db.customers.map(c => {
              const isSelected = selectedCustomer?.id === c.id;
              const hasDebt = c.balance > 0;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedCustomer(c)}
                  className={`w-full p-3 rounded-xl text-left transition flex items-center justify-between ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-white text-sm">{c.name}</div>
                    <div className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                      {c.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {c.phone}</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-mono font-bold text-sm ${hasDebt ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}`}>
                      {formatMoney(c.balance)}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Límite: {formatMoney(c.limit)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ficha & Extracto de Movimientos (7 Cols) */}
        <div className="lg:col-span-7 enterprise-card p-5 space-y-5">
          {selectedCustomer ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-white">
                    {selectedCustomer.name}
                  </h3>
                  <div className="text-xs text-slate-400 mt-0.5 space-x-2">
                    {selectedCustomer.address && <span>📍 {selectedCustomer.address}</span>}
                    {selectedCustomer.phone && <span>📞 {selectedCustomer.phone}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right mr-2">
                    <span className="text-[10px] uppercase font-bold text-slate-400">Saldo Actual</span>
                    <div className="text-xl font-mono font-black text-rose-600 dark:text-rose-400">
                      {formatMoney(selectedCustomer.balance)}
                    </div>
                  </div>
                  {hasPerm('clientes_cc') && (
                    <button
                      onClick={() => openModal('customerPayment', selectedCustomer)}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition flex items-center gap-1.5"
                    >
                      <DollarSign className="w-4 h-4" /> Registrar Pago
                    </button>
                  )}
                </div>
              </div>

              {/* Movimientos del cliente */}
              <div>
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-3 flex items-center gap-1.5">
                  <History className="w-4 h-4" /> Historial de Movimientos
                </h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
                    <thead className="text-[10px] uppercase text-slate-400 font-extrabold bg-slate-50 dark:bg-slate-800">
                      <tr>
                        <th className="px-3 py-2">Fecha</th>
                        <th className="px-3 py-2">Tipo</th>
                        <th className="px-3 py-2">Detalle / Comprobante</th>
                        <th className="px-3 py-2 text-right">Monto</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {customerMovements.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-slate-400">
                            No hay movimientos registrados para este cliente.
                          </td>
                        </tr>
                      ) : (
                        customerMovements.map(m => (
                          <tr key={m.id}>
                            <td className="px-3 py-2 text-slate-500">
                              {new Date(m.date).toLocaleString('es-AR')}
                            </td>
                            <td className="px-3 py-2 font-bold">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] ${
                                  m.type === 'CARGO'
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                }`}
                              >
                                {m.type === 'CARGO' ? 'Compra Fiada' : 'Abono / Pago'}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                              {m.detail}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-bold">
                              <span className={m.type === 'CARGO' ? 'text-rose-600' : 'text-emerald-600'}>
                                {m.type === 'CARGO' ? '+' : '-'} {formatMoney(m.amount)}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-slate-400">
              Selecciona un cliente de la lista para ver su estado de cuenta.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
