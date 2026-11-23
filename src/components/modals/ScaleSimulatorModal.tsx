import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { Scale, ShoppingCart } from 'lucide-react';
import JsBarcode from 'jsbarcode';
import { formatMoney } from '../../services/printer';

export const ScaleSimulatorModal: React.FC = () => {
  const { modals, closeModal, db, addToCart, showToast } = useApp();
  const isOpen = Boolean(modals.scaleSimulator?.isOpen);

  const weighableProducts = db.products.filter(p => p.weighable);
  const [selectedProductId, setSelectedProductId] = useState(weighableProducts[0]?.id || '');
  const [weightGrams, setWeightGrams] = useState(350);

  const selectedProduct = db.products.find(p => p.id === selectedProductId) || weighableProducts[0];

  // Generar código EAN-13: 20 + PLU(5) + GRAMOS(5) + CHECK
  let generatedBarcode = '';
  if (selectedProduct) {
    const prefix = '20';
    const plu = selectedProduct.code.padStart(5, '0');
    const grams = String(weightGrams).padStart(5, '0');
    const base12 = `${prefix}${plu}${grams}`;
    
    // Checksum EAN-13
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += parseInt(base12[i], 10) * (i % 2 === 0 ? 1 : 3);
    }
    const check = (10 - (sum % 10)) % 10;
    generatedBarcode = `${base12}${check}`;
  }

  useEffect(() => {
    if (isOpen && generatedBarcode) {
      try {
        JsBarcode('#scale-barcode-svg', generatedBarcode, {
          format: 'EAN13',
          width: 2,
          height: 50,
          displayValue: true
        });
      } catch (_) {}
    }
  }, [isOpen, generatedBarcode]);

  const handleSendToPOS = () => {
    if (!selectedProduct) return;
    const qtyKg = +(weightGrams / 1000).toFixed(3);
    addToCart(selectedProduct, qtyKg);
    showToast(`Balanza: ${qtyKg} Kg de ${selectedProduct.name} agregado al ticket.`, 'success');
    closeModal('scaleSimulator');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('scaleSimulator')}
      title="Simulador de Balanza Electrónica EAN-13"
      icon={<Scale className="w-5 h-5 text-blue-600" />}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Producto Pesable (Fiambrería / Carnicería)</label>
          <select
            value={selectedProductId}
            onChange={e => setSelectedProductId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            {weighableProducts.map(p => (
              <option key={p.id} value={p.id}>
                {p.name} ({formatMoney(p.price)}/Kg)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Peso en Gramos (g)</label>
          <input
            type="number"
            min="10"
            max="15000"
            step="10"
            value={weightGrams}
            onChange={e => setWeightGrams(parseInt(e.target.value, 10) || 100)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono font-bold text-center"
          />
          <div className="flex gap-2 mt-2">
            {[150, 250, 500, 1000].map(g => (
              <button
                key={g}
                type="button"
                onClick={() => setWeightGrams(g)}
                className="flex-1 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-xs font-mono font-bold"
              >
                {g}g
              </button>
            ))}
          </div>
        </div>

        {selectedProduct && (
          <div className="p-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-center space-y-2">
            <div className="text-xs font-bold text-slate-500">Etiqueta de Balanza Generada</div>
            <div className="text-sm font-extrabold">{selectedProduct.name}</div>
            <div className="text-xs text-slate-400">
              {weightGrams} gramos ({(weightGrams / 1000).toFixed(3)} Kg) • Total: {formatMoney((weightGrams / 1000) * selectedProduct.price)}
            </div>
            <div className="pt-2 flex justify-center">
              <svg id="scale-barcode-svg" className="max-w-full"></svg>
            </div>
          </div>
        )}

        <button
          onClick={handleSendToPOS}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2 mt-4"
        >
          <ShoppingCart className="w-4 h-4" /> Enviar Pesada al Carrito POS
        </button>
      </div>
    </ModalWrapper>
  );
};
