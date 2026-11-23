import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { DollarSign, CheckCircle2 } from 'lucide-react';
import type { Customer } from '../../types';
import { formatMoney } from '../../services/printer';

export const CustomerPaymentModal: React.FC = () => {
  const { modals, closeModal, updateDB, addAuditLog, currentUser, showToast } = useApp();
  const isOpen = Boolean(modals.customerPayment?.isOpen);
  const customer: Customer | undefined = modals.customerPayment?.data;

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'EFECTIVO' | 'DEBITO' | 'TRANSFERENCIA'>('EFECTIVO');
  const [note, setNote] = useState('');

  if (!customer) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (!val || val <= 0) {
      showToast('Ingresa un monto de pago válido mayor a 0.', 'warning');
      return;
    }

    const newCCMovement = {
      id: `ccm-${Date.now()}`,
      date: new Date().toISOString(),
      customerId: customer.id,
      customerName: customer.name,
      type: 'PAGO' as const,
      amount: val,
      paymentMethod: method,
      detail: note.trim() || `Pago a cuenta en ${method}`
    };

    updateDB(prev => {
      // 1. Descontar saldo del cliente
      const updatedCustomers = prev.customers.map(c =>
        c.id === customer.id ? { ...c, balance: Math.max(0, +(c.balance - val).toFixed(2)) } : c
      );

      // 2. Si fue en efectivo, registrar ingreso en caja
      let newCashMovements = prev.cashMovements;
      if (method === 'EFECTIVO') {
        newCashMovements = [
          {
            id: `cm-${Date.now()}`,
            date: new Date().toISOString(),
            type: 'INGRESO' as const,
            amount: val,
            reason: `Cobro fiado: ${customer.name}`,
            user: currentUser?.name || 'Cajero'
          },
          ...prev.cashMovements
        ];
      }

      return {
        ...prev,
        customers: updatedCustomers,
        ccMovements: [newCCMovement, ...prev.ccMovements],
        cashMovements: newCashMovements
      };
    });

    addAuditLog('Pago cuenta corriente', `${customer.name} abonó ${formatMoney(val)} (${method})`);
    showToast(`Pago de ${formatMoney(val)} registrado exitosamente.`, 'success');
    closeModal('customerPayment');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('customerPayment')}
      title={`Cobro a Cuenta Corriente: ${customer.name}`}
      icon={<DollarSign className="w-5 h-5 text-emerald-600" />}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 flex justify-between items-center text-xs">
          <span className="text-slate-500">Saldo Pendiente Actual:</span>
          <span className="font-mono font-black text-rose-600 text-sm">
            {formatMoney(customer.balance)}
          </span>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Monto que Abona ($)</label>
          <div className="flex gap-2">
            <input
              type="number"
              step="any"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0.00"
              required
              autoFocus
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono font-bold text-right"
            />
            <button
              type="button"
              onClick={() => setAmount(String(customer.balance))}
              className="px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold text-xs"
            >
              Pagar Todo
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Forma de Cobro</label>
          <select
            value={method}
            onChange={e => setMethod(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="EFECTIVO">Efectivo (Ingresa a caja)</option>
            <option value="DEBITO">Tarjeta de Débito</option>
            <option value="TRANSFERENCIA">Transferencia / QR</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Nota / Observación</label>
          <input
            type="text"
            value={note}
            onChange={e => setNote(e.target.value)}
            placeholder="ej: Abono parcial entrega recibo #12"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 mt-4"
        >
          <CheckCircle2 className="w-4 h-4" /> Registrar Cobro
        </button>
      </form>
    </ModalWrapper>
  );
};
