import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { Check, X, Scale, Hash } from 'lucide-react';
import type { Product } from '../../types';
import { formatMoney } from '../../services/printer';

export const QuantityModal: React.FC = () => {
  const { modals, closeModal, addToCart, updateCartQty, wholesaleMode, showToast } = useApp();
  const isOpen = Boolean(modals.quantity?.isOpen);
  const data = modals.quantity?.data;

  const product: Product | undefined = data?.product;
  const isEditingCart: boolean = Boolean(data?.isEditingCart);
  const initialQty: number = data?.initialQty !== undefined ? data.initialQty : 1;

  // Precio unitario efectivo (considerando si está activado mayorista)
  const unitPrice = product ? (wholesaleMode ? product.wholesale : product.price) : 0;

  const [qtyInput, setQtyInput] = useState<string>('1');
  const [amountInput, setAmountInput] = useState<string>('0');

  const qtyRef = useRef<HTMLInputElement>(null);

  // Inicializar al abrir
  useEffect(() => {
    if (isOpen && product) {
      const startQty = product.weighable ? +(initialQty || 1).toFixed(3) : Math.max(1, Math.round(initialQty || 1));
      setQtyInput(String(startQty));
      setAmountInput((startQty * unitPrice).toFixed(2));

      // Seleccionar texto para que al escribir reemplace directamente
      setTimeout(() => {
        qtyRef.current?.focus();
        qtyRef.current?.select();
      }, 60);
    }
  }, [isOpen, product, initialQty, unitPrice]);

  if (!product) return null;

  // Cuando el usuario cambia la CANTIDAD
  const handleQtyChange = (valStr: string) => {
    setQtyInput(valStr);
    const parsedQty = parseFloat(valStr);
    if (!isNaN(parsedQty) && parsedQty >= 0) {
      setAmountInput((parsedQty * unitPrice).toFixed(2));
    } else {
      setAmountInput('');
    }
  };

  // Cuando el usuario cambia el IMPORTE ($)
  const handleAmountChange = (valStr: string) => {
    setAmountInput(valStr);
    const parsedAmount = parseFloat(valStr);
    if (!isNaN(parsedAmount) && parsedAmount >= 0 && unitPrice > 0) {
      const calculatedQty = product.weighable
        ? +(parsedAmount / unitPrice).toFixed(3)
        : Math.round(parsedAmount / unitPrice);
      setQtyInput(String(calculatedQty));
    } else {
      setQtyInput('');
    }
  };

  // Botón directo para gramos o kilos
  const handleSetExactWeight = (kg: number) => {
    const formatted = +kg.toFixed(3);
    setQtyInput(String(formatted));
    setAmountInput((formatted * unitPrice).toFixed(2));
    qtyRef.current?.focus();
  };

  const handleConfirm = () => {
    const finalQty = parseFloat(qtyInput);
    if (isNaN(finalQty) || finalQty <= 0) {
      showToast('Ingresa una cantidad válida mayor a 0', 'warning');
      return;
    }

    if (isEditingCart) {
      updateCartQty(product.id, finalQty);
      showToast(`Cantidad actualizada: ${finalQty} ${product.weighable ? 'Kg' : 'u.'}`, 'info');
    } else {
      addToCart(product, finalQty);
      showToast(
        `Agregado: ${finalQty} ${product.weighable ? 'Kg' : 'u.'} de ${product.name}`,
        'success'
      );
    }

    closeModal('quantity');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleConfirm();
    }
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('quantity')}
      title="¿Cantidad del Producto?"
      icon={product.weighable ? <Scale className="w-5 h-5 text-blue-600" /> : <Hash className="w-5 h-5 text-blue-600" />}
      maxWidth="max-w-lg"
    >
      <div className="space-y-4" onKeyDown={handleKeyDown}>
        
        {/* ENCABEZADO: NOMBRE DEL PRODUCTO & PRECIO UNITARIO */}
        <div className="text-center py-2 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white uppercase tracking-wide">
            {product.name}
          </h3>
          <div className="text-xs text-slate-500 font-mono mt-1">
            Cód: {product.code} • {product.dept}
          </div>
          <div className="text-sm sm:text-base font-extrabold text-blue-600 dark:text-blue-400 font-mono mt-1">
            Precio Unitario = {formatMoney(unitPrice)} {product.weighable ? 'x Kg' : 'x unidad'}
          </div>
        </div>

        {/* INPUTS BIDIRECCIONALES ESTILO ELEVENTA */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          
          {/* Input 1: Cantidad del Producto */}
          <div className="p-3 rounded-xl border-2 border-blue-500/80 bg-blue-50/20 dark:bg-blue-950/20 space-y-1.5">
            <label className="block text-xs font-black uppercase text-blue-800 dark:text-blue-300">
              {product.weighable ? 'Cantidad (en Kg):' : 'Cantidad (Unidades):'}
            </label>
            <input
              ref={qtyRef}
              type="number"
              step="any"
              min="0"
              value={qtyInput}
              onChange={e => handleQtyChange(e.target.value)}
              placeholder={product.weighable ? "1.000" : "1"}
              className="w-full px-3 py-2 rounded-lg border-2 border-blue-600 dark:border-blue-400 bg-white dark:bg-slate-900 text-xl font-mono font-black text-slate-900 dark:text-white text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="text-[11px] text-slate-500 text-right">
              {product.weighable ? 'Ej: 0.250 para 250 gramos' : 'Unidades a cargar'}
            </div>
          </div>

          {/* Input 2: Importe Actual / Total ($) */}
          <div className="p-3 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 space-y-1.5">
            <label className="block text-xs font-black uppercase text-slate-700 dark:text-slate-300">
              Importe Actual ($):
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2.5 text-sm font-bold text-slate-400">$</span>
              <input
                type="number"
                step="any"
                min="0"
                value={amountInput}
                onChange={e => handleAmountChange(e.target.value)}
                placeholder="0.00"
                className="w-full pl-7 pr-3 py-2 rounded-lg border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xl font-mono font-black text-slate-900 dark:text-white text-right focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="text-[11px] text-slate-500 text-right">
              Escribe el importe para calcular peso
            </div>
          </div>
        </div>

        {/* BOTONERA RÁPIDA DE PESOS / GRAMOS (SI ES PESABLE) O UNIDADES */}
        {product.weighable ? (
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Atajos de Gramos & Kilos:
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {[
                { label: '100g', kg: 0.1 },
                { label: '150g', kg: 0.15 },
                { label: '200g', kg: 0.2 },
                { label: '250g', kg: 0.25 },
                { label: '500g', kg: 0.5 },
                { label: '1 Kg', kg: 1.0 },
                { label: '2 Kg', kg: 2.0 }
              ].map(item => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleSetExactWeight(item.kg)}
                  className="py-1.5 px-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-500 text-slate-800 dark:text-slate-200 font-mono font-bold text-xs transition"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
              Atajos de Unidades:
            </span>
            <div className="grid grid-cols-6 gap-1.5">
              {[1, 2, 3, 5, 6, 12].map(u => (
                <button
                  key={u}
                  type="button"
                  onClick={() => handleSetExactWeight(u)}
                  className="py-1.5 px-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-500 text-slate-800 dark:text-slate-200 font-mono font-bold text-xs transition"
                >
                  {u} u.
                </button>
              ))}
            </div>
          </div>
        )}

        {/* BOTONES ACEPTAR (ENTER) Y CANCELAR (ESC) */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={handleConfirm}
            className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md shadow-emerald-600/25 transition flex items-center justify-center gap-2"
          >
            <Check className="w-5 h-5" />
            <span>Aceptar (Enter)</span>
          </button>

          <button
            type="button"
            onClick={() => closeModal('quantity')}
            className="py-3 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-sm transition flex items-center justify-center gap-2"
          >
            <X className="w-5 h-5" />
            <span>Cancelar (Esc)</span>
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};
