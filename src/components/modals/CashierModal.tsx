import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { UserPlus, Lock } from 'lucide-react';
import { DEFAULT_CASHIER_PERMISSIONS } from '../../config/constants';
import { hashLocalPassword } from '../../services/security';
import type { User } from '../../types';

export const CashierModal: React.FC = () => {
  const { modals, closeModal, updateDB, addAuditLog, showToast } = useApp();
  const isOpen = Boolean(modals.cashier?.isOpen);

  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !pin.trim()) {
      showToast('Por favor completa el nombre y el PIN del cajero.', 'warning');
      return;
    }

    const pinHash = await hashLocalPassword(pin.trim());

    const newUser: User = {
      id: `u-${Date.now()}`,
      name: name.trim(),
      email: email.trim() || undefined,
      role: 'cajero',
      pinHash,
      permissions: { ...DEFAULT_CASHIER_PERMISSIONS }
    };

    updateDB(prev => ({
      ...prev,
      users: [...prev.users, newUser]
    }));

    addAuditLog('Cajero registrado', `${newUser.name} (${newUser.id})`);
    showToast(`Cajero "${newUser.name}" habilitado con éxito.`, 'success');
    closeModal('cashier');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('cashier')}
      title="Habilitar Nuevo Usuario / Cajero"
      icon={<UserPlus className="w-5 h-5 text-blue-600" />}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Nombre Completo del Cajero</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="ej: María Gómez - Turno Mañana"
            required
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">PIN de Acceso (4 dígitos)</label>
          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="password"
              maxLength={6}
              value={pin}
              onChange={e => setPin(e.target.value)}
              placeholder="••••"
              required
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-base font-mono font-bold text-center tracking-widest"
            />
          </div>
          <p className="text-[10px] text-slate-400 mt-1 text-center">
            El PIN se almacena de forma segura con cifrado SHA-256 local.
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Correo Electrónico (Opcional)</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="cajero@comercio.com"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2 mt-4"
        >
          <UserPlus className="w-4 h-4" /> Crear y Habilitar Cajero
        </button>
      </form>
    </ModalWrapper>
  );
};
