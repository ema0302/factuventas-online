import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { Search, ShoppingCart, Package, Users, Wallet, Tag, ArrowRight } from 'lucide-react';
import type { ActiveTab } from '../../types';
import { formatMoney } from '../../services/printer';

export const CommandPaletteModal: React.FC = () => {
  const {
    modals,
    closeModal,
    openModal,
    db,
    addToCart,
    setSelectedCustomer,
    setActiveTab,
    showToast
  } = useApp();

  const isOpen = Boolean(modals.commandPalette?.isOpen);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Escuchar atajo global Ctrl + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          closeModal('commandPalette');
        } else {
          openModal('commandPalette');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, openModal, closeModal]);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  // Módulos
  const modules: { id: ActiveTab; label: string; icon: any }[] = [
    { id: 'pos', label: 'Ir a Punto de Venta (POS)', icon: ShoppingCart },
    { id: 'productos', label: 'Ir a Catálogo de Productos', icon: Package },
    { id: 'clientes', label: 'Ir a Cuenta Corriente (Fiado)', icon: Users },
    { id: 'caja', label: 'Ir a Control de Caja & Arqueo', icon: Wallet },
    { id: 'carteleria', label: 'Ir a Cartelería de Góndola', icon: Tag }
  ];

  const matchedModules = modules.filter(m => m.label.toLowerCase().includes(q));
  const matchedProducts = q
    ? db.products.filter(p => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)).slice(0, 5)
    : [];
  const matchedCustomers = q
    ? db.customers.filter(c => c.name.toLowerCase().includes(q)).slice(0, 3)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={() => closeModal('commandPalette')}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Buscar productos, clientes o módulos... [Esc para salir]"
            className="w-full text-sm font-medium focus:outline-none bg-transparent text-slate-800 dark:text-white"
          />
          <span className="text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
            ESC
          </span>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {/* Módulos */}
          {matchedModules.length > 0 && (
            <div className="py-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 px-3 py-1 block">
                Navegación
              </span>
              {matchedModules.map(m => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      setActiveTab(m.id);
                      closeModal('commandPalette');
                    }}
                    className="w-full px-3 py-2 rounded-xl flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left"
                  >
                    <div className="flex items-center gap-2 font-bold text-slate-700 dark:text-slate-300">
                      <Icon className="w-4 h-4 text-blue-500" />
                      {m.label}
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}

          {/* Productos encontrados */}
          {matchedProducts.length > 0 && (
            <div className="py-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 px-3 py-1 block">
                Productos (Agregar al carrito)
              </span>
              {matchedProducts.map(p => (
                <button
                  key={p.id}
                  onClick={() => {
                    addToCart(p, 1);
                    setActiveTab('pos');
                    closeModal('commandPalette');
                    showToast(`Agregado al POS: ${p.name}`, 'success');
                  }}
                  className="w-full px-3 py-2 rounded-xl flex items-center justify-between hover:bg-blue-50 dark:hover:bg-blue-950/40 transition text-left"
                >
                  <div>
                    <div className="font-bold text-slate-800 dark:text-white">{p.name}</div>
                    <div className="text-[10px] text-slate-400 font-mono">Cód: {p.code}</div>
                  </div>
                  <div className="font-mono font-bold text-blue-600 dark:text-blue-400">
                    {formatMoney(p.price)}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Clientes encontrados */}
          {matchedCustomers.length > 0 && (
            <div className="py-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 px-3 py-1 block">
                Clientes (Asignar a ticket)
              </span>
              {matchedCustomers.map(c => (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedCustomer(c);
                    setActiveTab('pos');
                    closeModal('commandPalette');
                    showToast(`Cliente asignado: ${c.name}`, 'info');
                  }}
                  className="w-full px-3 py-2 rounded-xl flex items-center justify-between hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition text-left"
                >
                  <div className="font-bold text-slate-800 dark:text-white">{c.name}</div>
                  <div className="font-mono text-rose-600 font-bold">
                    Saldo: {formatMoney(c.balance)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
