import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { ArrowUpDown, CheckCircle2, Tag } from 'lucide-react';

export const BulkPriceModal: React.FC = () => {
  const { modals, closeModal, db, updateDB, addAuditLog, showToast } = useApp();
  const isOpen = Boolean(modals.bulkPrice?.isOpen);

  const [scope, setScope] = useState<'all' | 'dept' | 'supplier'>('dept');
  const [targetVal, setTargetVal] = useState('');
  const [adjustType, setAdjustType] = useState<'percent' | 'fixed'>('percent');
  const [value, setValue] = useState('');
  const [rounding, setRounding] = useState<'none' | '10' | '50' | '100'>('10');
  const [addToSignage, setAddToSignage] = useState(true);

  const departments = Array.from(new Set(db.products.map(p => p.dept)));
  const suppliers = Array.from(new Set(db.products.map(p => p.supplier).filter(Boolean)));

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(value);
    if (!num || num === 0) {
      showToast('Ingresa un valor de ajuste válido.', 'warning');
      return;
    }

    const roundPrice = (p: number) => {
      if (rounding === '10') return Math.round(p / 10) * 10;
      if (rounding === '50') return Math.round(p / 50) * 50;
      if (rounding === '100') return Math.round(p / 100) * 100;
      return +p.toFixed(2);
    };

    let count = 0;
    updateDB(prev => {
      const updated = prev.products.map(p => {
        let match = false;
        if (scope === 'all') match = true;
        if (scope === 'dept' && p.dept === targetVal) match = true;
        if (scope === 'supplier' && p.supplier === targetVal) match = true;

        if (match) {
          count++;
          let newPrice = p.price;
          let newWholesale = p.wholesale;

          if (adjustType === 'percent') {
            newPrice = roundPrice(p.price * (1 + num / 100));
            newWholesale = roundPrice(p.wholesale * (1 + num / 100));
          } else {
            newPrice = roundPrice(p.price + num);
            newWholesale = roundPrice(p.wholesale + num);
          }

          return {
            ...p,
            price: Math.max(1, newPrice),
            wholesale: Math.max(1, newWholesale),
            pendingSign: addToSignage ? true : p.pendingSign
          };
        }
        return p;
      });

      return { ...prev, products: updated };
    });

    addAuditLog(
      'Aumento masivo de precios',
      `${count} productos ajustados (${adjustType === 'percent' ? `${num}%` : `$${num}`})`
    );
    showToast(`Se actualizaron ${count} productos correctamente.`, 'success');
    closeModal('bulkPrice');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('bulkPrice')}
      title="Actualización Masiva de Precios"
      icon={<ArrowUpDown className="w-5 h-5 text-purple-600" />}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleApply} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Alcance del Ajuste</label>
          <select
            value={scope}
            onChange={e => {
              setScope(e.target.value as any);
              setTargetVal('');
            }}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="dept">Por Rubro / Departamento</option>
            <option value="supplier">Por Proveedor</option>
            <option value="all">Todo el Catálogo</option>
          </select>
        </div>

        {scope === 'dept' && (
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Seleccionar Rubro</label>
            <select
              value={targetVal}
              onChange={e => setTargetVal(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
            >
              <option value="">Elegir un rubro...</option>
              {departments.map(d => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        )}

        {scope === 'supplier' && (
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Seleccionar Proveedor</label>
            <select
              value={targetVal}
              onChange={e => setTargetVal(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
            >
              <option value="">Elegir un proveedor...</option>
              {suppliers.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Tipo de Ajuste</label>
            <select
              value={adjustType}
              onChange={e => setAdjustType(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            >
              <option value="percent">Porcentaje (%)</option>
              <option value="fixed">Monto Fijo ($)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">
              Valor {adjustType === 'percent' ? '(ej: 15)' : '(ej: 200)'}
            </label>
            <input
              type="number"
              step="any"
              value={value}
              onChange={e => setValue(e.target.value)}
              placeholder={adjustType === 'percent' ? '15%' : '$200'}
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-right"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Regla de Redondeo Comercial</label>
          <select
            value={rounding}
            onChange={e => setRounding(e.target.value as any)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          >
            <option value="none">Sin redondeo (centavos exactos)</option>
            <option value="10">Redondear a los $10 más cercanos</option>
            <option value="50">Redondear a los $50 más cercanos</option>
            <option value="100">Redondear a los $100 más cercanos</option>
          </select>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={addToSignage}
              onChange={e => setAddToSignage(e.target.checked)}
              className="rounded text-purple-600"
            />
            <span className="flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-purple-600" />
              Encolar automáticamente para imprimir carteles de góndola
            </span>
          </label>
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/20 transition flex items-center justify-center gap-2 mt-4"
        >
          <CheckCircle2 className="w-4 h-4" /> Aplicar Aumento a los Productos
        </button>
      </form>
    </ModalWrapper>
  );
};
