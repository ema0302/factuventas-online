import React from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShoppingCart,
  Package,
  Sparkles,
  Users,
  Wallet,
  Truck,
  AlertTriangle,
  Tag,
  BarChart3,
  ShieldCheck,
  Moon,
  Sun,
  LogOut,
  Cloud,
  CheckCircle2,
  Clock,
  Layers
} from 'lucide-react';
import type { ActiveTab } from '../../types';

export const Header: React.FC = () => {
  const {
    db,
    currentUser,
    activeTab,
    setActiveTab,
    isDarkMode,
    toggleDarkMode,
    logout,
    hasPerm,
    syncStatus,
    wholesaleMode,
    setWholesaleMode,
    parkedTickets
  } = useApp();

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode; perm?: any }[] = [
    { id: 'pos', label: 'Caja POS', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'productos', label: 'Productos', icon: <Package className="w-4 h-4" />, perm: 'productos_editar' },
    { id: 'promociones', label: 'Promos', icon: <Sparkles className="w-4 h-4" />, perm: 'promociones' },
    { id: 'clientes', label: 'Fiado (CC)', icon: <Users className="w-4 h-4" />, perm: 'clientes_cc' },
    { id: 'caja', label: 'Arqueo', icon: <Wallet className="w-4 h-4" />, perm: 'movimientos_caja' },
    { id: 'reposicion', label: 'Reposición', icon: <Truck className="w-4 h-4" /> },
    { id: 'vencimientos', label: 'Vencimientos', icon: <AlertTriangle className="w-4 h-4" /> },
    { id: 'carteleria', label: 'Cartelería', icon: <Tag className="w-4 h-4" /> },
    { id: 'reportes', label: 'Reportes', icon: <BarChart3 className="w-4 h-4" />, perm: 'reportes' },
    { id: 'admin', label: 'Admin', icon: <ShieldCheck className="w-4 h-4" />, perm: 'admin_panel' }
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b-2 border-slate-300 dark:border-slate-700 shadow-sm transition-colors">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Logo & Info Comercio */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 font-black text-lg">
              FV
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 dark:text-white text-base leading-tight">
                  {db.settings.commerceName || 'FactuVentas POS Pro'}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                  v2.1
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>PV {String(db.settings.ptoVta).padStart(4, '0')}</span>
                <span>•</span>
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  {syncStatus === 'synced' ? (
                    <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Nube sincronizada
                    </span>
                  ) : (
                    <span className="text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <Cloud className="w-3 h-3" /> Guardado local
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Acciones Rápidas Centrales */}
          <div className="hidden lg:flex items-center gap-2">
            {/* Switch Mayorista */}
            {hasPerm('descuentos') && (
              <button
                onClick={() => setWholesaleMode(!wholesaleMode)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                  wholesaleMode
                    ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-500/30'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Mayorista {wholesaleMode ? 'ACTIVADO' : 'OFF'}
              </button>
            )}

            {/* Tickets en espera */}
            {parkedTickets.length > 0 && (
              <button
                onClick={() => setActiveTab('pos')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 animate-pulse"
              >
                <Clock className="w-3.5 h-3.5" />
                {parkedTickets.length} en espera
              </button>
            )}
          </div>

          {/* Usuario & Modo Oscuro */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleDarkMode}
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition"
              title="Cambiar tema claro/oscuro"
            >
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {currentUser && (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                <div className="text-right hidden sm:block">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {currentUser.name}
                  </div>
                  <span className="text-[10px] uppercase font-bold text-blue-600 dark:text-blue-400">
                    {currentUser.role === 'admin' ? 'Administrador' : 'Cajero'}
                  </span>
                </div>
                <button
                  onClick={logout}
                  className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition"
                  title="Cerrar sesión de caja"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Barra de Navegación por Módulos */}
        <nav className="flex items-center gap-1 overflow-x-auto py-2 border-t border-slate-100 dark:border-slate-800 no-scrollbar">
          {navItems
            .filter(item => !item.perm || hasPerm(item.perm))
            .map(item => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
        </nav>
      </div>
    </header>
  );
};
