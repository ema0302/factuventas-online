import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { Tag, Search, ShoppingBag } from 'lucide-react';
import type { Product } from '../../types';
import { formatMoney } from '../../services/printer';

export const PriceCheckerModal: React.FC = () => {
  const { modals, closeModal, db } = useApp();
  const isOpen = Boolean(modals.priceChecker?.isOpen);

  const [code, setCode] = useState('');
  const [foundProduct, setFoundProduct] = useState<Product | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setCode('');
      setFoundProduct(null);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = code.trim().toLowerCase();
    if (!q) return;

    const prod = db.products.find(
      p => p.code.toLowerCase() === q || p.name.toLowerCase().includes(q)
    );
    setFoundProduct(prod || null);
    setCode('');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('priceChecker')}
      title="Verificador de Precios"
      icon={<Tag className="w-5 h-5 text-purple-600" />}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <form onSubmit={handleSearch}>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              ref={inputRef}
              type="text"
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="Escaneá el código del producto aquí..."
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-mono font-bold focus:ring-2 focus:ring-purple-500"
            />
          </div>
        </form>

        {foundProduct ? (
          <div className="p-6 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white text-center space-y-3 shadow-xl">
            <div className="w-12 h-12 rounded-full bg-white/20 mx-auto flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black">{foundProduct.name}</h3>
            <p className="text-xs text-purple-100">{foundProduct.dept} • Cód: {foundProduct.code}</p>

            <div className="pt-2">
              <span className="text-xs uppercase font-extrabold tracking-wider text-purple-200">
                Precio al Público
              </span>
              <div className="text-4xl font-black font-mono">
                {formatMoney(foundProduct.price)}
              </div>
            </div>

            {foundProduct.wholesale > 0 && (
              <div className="text-xs bg-black/20 py-1 px-3 rounded-full inline-block text-purple-200 font-semibold">
                Mayorista: {formatMoney(foundProduct.wholesale)}
              </div>
            )}
          </div>
        ) : (
          <div className="py-12 text-center text-slate-400 text-xs">
            Pasá el lector de código de barras para consultar el precio en pantalla.
          </div>
        )}
      </div>
    </ModalWrapper>
  );
};
