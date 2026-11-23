import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Tag, Printer, CheckSquare, Square } from 'lucide-react';
import JsBarcode from 'jsbarcode';
import { formatMoney } from '../../services/printer';

export const SignageView: React.FC = () => {
  const { db, updateDB, showToast } = useApp();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const pendingProducts = db.products.filter(p => p.pendingSign);

  useEffect(() => {
    // Generar códigos de barra SVG con JsBarcode
    selectedIds.forEach(id => {
      const p = db.products.find(item => item.id === id);
      if (p && p.code) {
        try {
          JsBarcode(`#barcode-${p.id}`, p.code, {
            format: 'CODE128',
            width: 1.5,
            height: 35,
            displayValue: true,
            fontSize: 10
          });
        } catch (_) {}
      }
    });
  }, [selectedIds, db.products]);

  const handleSelectAll = () => {
    if (selectedIds.length === pendingProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(pendingProducts.map(p => p.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]));
  };

  const handleClearQueue = () => {
    updateDB(prev => ({
      ...prev,
      products: prev.products.map(p => ({ ...p, pendingSign: false }))
    }));
    setSelectedIds([]);
    showToast('Cola de cartelería vaciada', 'info');
  };

  const handlePrintSignage = () => {
    const printArea = document.getElementById('print-area');
    if (!printArea) return;

    const itemsToPrint = db.products.filter(p => selectedIds.includes(p.id));
    if (itemsToPrint.length === 0) {
      showToast('Selecciona al menos un cartel para imprimir.', 'warning');
      return;
    }

    const cardsHtml = itemsToPrint
      .map(
        p => `
      <div style="border: 2px solid black; padding: 12px; border-radius: 8px; page-break-inside: avoid; text-align: center; margin-bottom: 12px;">
        <h2 style="font-size: 16px; font-weight: bold; margin: 0 0 6px 0;">${p.name}</h2>
        <div style="font-size: 11px; color: #555; margin-bottom: 8px;">${p.dept} · Cód: ${p.code}</div>
        <div style="font-size: 28px; font-weight: 900; margin: 6px 0;">${formatMoney(p.price)}</div>
        ${p.wholesale > 0 ? `<div style="font-size: 13px; font-weight: bold; color: #444;">Mayorista: ${formatMoney(p.wholesale)}</div>` : ''}
      </div>
    `
      )
      .join('');

    printArea.innerHTML = `
      <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; padding: 20px;">
        ${cardsHtml}
      </div>
    `;

    window.print();
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Tag className="w-6 h-6 text-purple-600" />
            Cartelería de Góndola y Cola de Impresión
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Los productos con precios actualizados se encolan automáticamente aquí para reimprimir etiquetas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleClearQueue}
            disabled={pendingProducts.length === 0}
            className="px-3 py-2 text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-600 dark:text-slate-300 rounded-xl transition disabled:opacity-50"
          >
            Vaciar Cola
          </button>
          <button
            onClick={handlePrintSignage}
            disabled={selectedIds.length === 0}
            className="flex items-center gap-1.5 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-md shadow-purple-600/20 transition disabled:opacity-50"
          >
            <Printer className="w-4 h-4" /> Imprimir Seleccionados ({selectedIds.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lista de Selección (5 Cols) */}
        <div className="lg:col-span-5 enterprise-card p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <button
              onClick={handleSelectAll}
              className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300"
            >
              {selectedIds.length === pendingProducts.length && pendingProducts.length > 0 ? (
                <CheckSquare className="w-4 h-4 text-purple-600" />
              ) : (
                <Square className="w-4 h-4 text-slate-400" />
              )}
              <span>Seleccionar Todos ({pendingProducts.length})</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[500px] overflow-y-auto">
            {pendingProducts.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No hay productos pendientes de cartelería.
              </div>
            ) : (
              pendingProducts.map(p => {
                const isSelected = selectedIds.includes(p.id);
                return (
                  <div
                    key={p.id}
                    onClick={() => toggleSelect(p.id)}
                    className="py-2.5 px-2 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 rounded-lg transition"
                  >
                    <div className="flex items-center gap-2.5">
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-purple-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <div>
                        <div className="font-bold text-xs text-slate-800 dark:text-white">{p.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">Cód: {p.code}</div>
                      </div>
                    </div>
                    <div className="font-mono font-bold text-xs text-purple-600 dark:text-purple-400">
                      {formatMoney(p.price)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Vista Previa de Carteles (7 Cols) */}
        <div className="lg:col-span-7 enterprise-card p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase text-slate-400">
            Vista Previa de Etiquetas de Góndola
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {selectedIds.length === 0 ? (
              <div className="col-span-full py-16 text-center text-slate-400 text-xs">
                Selecciona carteles de la lista para previsualizarlos aquí.
              </div>
            ) : (
              db.products
                .filter(p => selectedIds.includes(p.id))
                .map(p => (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl border-2 border-slate-900 dark:border-slate-700 bg-white dark:bg-slate-900 text-center shadow-md space-y-2"
                  >
                    <h4 className="font-extrabold text-slate-900 dark:text-white text-sm line-clamp-1">
                      {p.name}
                    </h4>
                    <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                      {p.dept}
                    </span>

                    <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
                      {formatMoney(p.price)}
                    </div>

                    {p.wholesale > 0 && (
                      <div className="text-[11px] font-bold text-purple-600 dark:text-purple-400">
                        Mayorista: {formatMoney(p.wholesale)}
                      </div>
                    )}

                    <div className="pt-2 flex justify-center">
                      <svg id={`barcode-${p.id}`} className="max-w-full"></svg>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
