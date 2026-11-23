import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { Users, UserPlus } from 'lucide-react';
import type { Customer } from '../../types';

export const CustomerModal: React.FC = () => {
  const { modals, closeModal, updateDB, addAuditLog, showToast } = useApp();
  const isOpen = Boolean(modals.customer?.isOpen);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [limit, setLimit] = useState('50000');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Ingresa el nombre del cliente.', 'warning');
      return;
    }

    const newCustomer: Customer = {
      id: `c-${Date.now()}`,
      name: name.trim(),
      phone: phone.trim(),
      email: '',
      address: address.trim(),
      notes: notes.trim(),
      limit: parseFloat(limit) || 50000,
      balance: 0,
      unlimited: false
    };

    updateDB(prev => ({
      ...prev,
      customers: [...prev.customers, newCustomer]
    }));

    addAuditLog('Cliente registrado', newCustomer.name);
    showToast('Cliente registrado con cuenta corriente', 'success');
    closeModal('customer');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('customer')}
      title="Nuevo Cliente para Fiado (Cuenta Corriente)"
      icon={<Users className="w-5 h-5 text-blue-600" />}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Nombre y Apellido</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="ej: Juan Pérez (Vecino)"
            required
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Teléfono / WhatsApp</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="ej: 2634551122"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Límite de Crédito ($)</label>
            <input
              type="number"
              value={limit}
              onChange={e => setLimit(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-right"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Dirección / Barrio</label>
          <input
            type="text"
            value={address}
            onChange={e => setAddress(e.target.value)}
            placeholder="ej: San Martín 450"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Observaciones</label>
          <input
            type="text"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="ej: Paga los días 10 de cada mes"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2 mt-4"
        >
          <UserPlus className="w-4 h-4" /> Registrar Cliente
        </button>
      </form>
    </ModalWrapper>
  );
};
