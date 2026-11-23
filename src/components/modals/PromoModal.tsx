import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { Sparkles, Plus } from 'lucide-react';
import type { Promotion } from '../../types';

export const PromoModal: React.FC = () => {
  const { modals, closeModal, db, updateDB, addAuditLog, showToast } = useApp();
  const isOpen = Boolean(modals.promo?.isOpen);

  const [name, setName] = useState('');
  const [scope, setScope] = useState<'product' | 'category'>('product');
  const [targetId, setTargetId] = useState(db.products[0]?.id || '');
  const [mode, setMode] = useState<'pairs' | 'combo'>('pairs');
  const [units, setUnits] = useState(2);
  const [discountPct, setDiscountPct] = useState(50);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Ingresa un nombre para la promoción.', 'warning');
      return;
    }

    const newPromo: Promotion = {
      id: `pr-${Date.now()}`,
      name: name.trim(),
      units: Number(units) || 2,
      discountPct: Number(discountPct) || 50,
      mode,
      scope,
      targetId,
      active: true
    };

    updateDB(prev => ({
      ...prev,
      promos: [...prev.promos, newPromo]
    }));

    addAuditLog('Promoción creada', newPromo.name);
    showToast('Promoción activada exitosamente', 'success');
    closeModal('promo');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('promo')}
      title="Nueva Promoción Automática"
      icon={<Sparkles className="w-5 h-5 text-emerald-500" />}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Nombre Descriptivo</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="ej: 2da unidad al 50% en Galletitas Oreo"
            required
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Modalidad</label>
            <select
              value={mode}
              onChange={e => setMode(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              <option value="pairs">Pack / 2da Unidad (2x1, 3x2, etc.)</option>
              <option value="combo">Descuento Global por Cantidad</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Aplica sobre</label>
            <select
              value={scope}
              onChange={e => setScope(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              <option value="product">Producto Individual</option>
              <option value="category">Todo el Rubro</option>
            </select>
          </div>
        </div>

        {scope === 'product' && (
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Producto Objetivo</label>
            <select
              value={targetId}
              onChange={e => setTargetId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              {db.products.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} (Cód: {p.code})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Unidades Requeridas</label>
            <input
              type="number"
              min="2"
              value={units}
              onChange={e => setUnits(parseInt(e.target.value, 10) || 2)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-center font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">% de Descuento (50%=2da al 50%, 100%=3x2)</label>
            <input
              type="number"
              min="1"
              max="100"
              value={discountPct}
              onChange={e => setDiscountPct(parseInt(e.target.value, 10) || 50)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-center font-mono font-bold text-emerald-600"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition flex items-center justify-center gap-2 mt-4"
        >
          <Plus className="w-4 h-4" /> Guardar y Activar Promoción
        </button>
      </form>
    </ModalWrapper>
  );
};
