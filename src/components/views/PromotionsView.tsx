import React from 'react';
import { useApp } from '../../context/AppContext';
import { Sparkles, Plus, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import type { Promotion } from '../../types';

export const PromotionsView: React.FC = () => {
  const { db, updateDB, addAuditLog, openModal, showToast, hasPerm } = useApp();

  const handleTogglePromo = (promo: Promotion) => {
    updateDB(prev => ({
      ...prev,
      promos: prev.promos.map(p => (p.id === promo.id ? { ...p, active: !p.active } : p))
    }));
    showToast(`Promoción "${promo.name}" ${!promo.active ? 'activada' : 'desactivada'}`, 'info');
  };

  const handleDeletePromo = (id: string, name: string) => {
    if (!window.confirm(`¿Eliminar la promoción "${name}"?`)) return;
    updateDB(prev => ({
      ...prev,
      promos: prev.promos.filter(p => p.id !== id)
    }));
    addAuditLog('Promoción eliminada', name);
    showToast('Promoción eliminada', 'info');
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-emerald-500" />
            Promociones y Combos Automáticos
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Se aplican automáticamente en la terminal POS al escanear los productos correspondientes.
          </p>
        </div>

        {hasPerm('promociones') && (
          <button
            onClick={() => openModal('promo')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/20 transition"
          >
            <Plus className="w-4 h-4" />
            Nueva Promoción
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {db.promos.length === 0 ? (
          <div className="col-span-full enterprise-card p-12 text-center text-slate-400 text-sm">
            No hay promociones activas registradas.
          </div>
        ) : (
          db.promos.map(promo => {
            const targetProd = db.products.find(p => p.id === promo.targetId);
            return (
              <div
                key={promo.id}
                className={`enterprise-card p-5 transition flex flex-col justify-between border-2 ${
                  promo.active
                    ? 'border-emerald-500/30 bg-emerald-50/10'
                    : 'border-slate-200 dark:border-slate-800 opacity-60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400">
                      {promo.mode === 'pairs' ? 'Pack / 2da Unidad' : 'Combo Fijo'}
                    </span>
                    <button
                      onClick={() => handleTogglePromo(promo)}
                      className="text-slate-400 hover:text-emerald-600 transition"
                      title={promo.active ? 'Desactivar' : 'Activar'}
                    >
                      {promo.active ? (
                        <ToggleRight className="w-7 h-7 text-emerald-600" />
                      ) : (
                        <ToggleLeft className="w-7 h-7" />
                      )}
                    </button>
                  </div>

                  <h3 className="font-extrabold text-slate-800 dark:text-white text-sm mb-1">
                    {promo.name}
                  </h3>

                  <div className="text-xs text-slate-500 space-y-1 mt-3">
                    <div>
                      <span className="font-semibold">Regla:</span> {promo.units} unidades al{' '}
                      {promo.discountPct}% OFF
                    </div>
                    <div>
                      <span className="font-semibold">Aplica a:</span>{' '}
                      {targetProd ? targetProd.name : promo.targetId || 'Todos'}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end mt-4">
                  <button
                    onClick={() => handleDeletePromo(promo.id, promo.name)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                    title="Eliminar promo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
