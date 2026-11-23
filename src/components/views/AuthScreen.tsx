import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Cloud, CheckCircle2, LogIn, ShieldCheck, Store, KeyRound } from 'lucide-react';
import { buildSeedDatabase } from '../../config/constants';
import { saveCommerceDB } from '../../services/storage';
import { isSupabaseConfigured } from '../../config/supabase';

export const AuthScreen: React.FC = () => {
  const { commerceId, setCommerceId, db, loginWithPin, showToast } = useApp();
  const [activeTab, setActiveTab] = useState<'pin' | 'login' | 'register'>('pin');

  // PIN Form state
  const [pinCommerceId, setPinCommerceId] = useState(commerceId);
  const [selectedUserId, setSelectedUserId] = useState(db.users[0]?.id || '');
  const [pinCode, setPinCode] = useState('');
  const [loading, setLoading] = useState(false);

  // Register Form state
  const [regId, setRegId] = useState('');
  const [regName, setRegName] = useState('');
  const [regCategory, setRegCategory] = useState('Autoservicio / Almacén');
  const [regEmail, setRegEmail] = useState('');
  const [regPin, setRegPin] = useState('1234');

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinCommerceId || !pinCode) {
      showToast('Por favor completa el ID de comercio y el PIN', 'warning');
      return;
    }
    setLoading(true);
    const res = await loginWithPin(pinCommerceId, selectedUserId, pinCode);
    setLoading(false);
    if (!res.success) {
      showToast(res.error || 'PIN incorrecto', 'error');
    }
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = regId.trim().toLowerCase().replace(/\s+/g, '-');
    if (!cleanId || !regName || !regPin) {
      showToast('Completa todos los campos obligatorios.', 'warning');
      return;
    }

    const newDb = buildSeedDatabase(cleanId, regName, regCategory, regEmail, regPin, true);
    saveCommerceDB(cleanId, newDb);
    setCommerceId(cleanId);
    setPinCommerceId(cleanId);
    setSelectedUserId(newDb.users[0].id);
    setActiveTab('pin');
    showToast('¡Comercio registrado con éxito! Ya podés ingresar con el PIN.', 'success');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-4">
      <div className="w-full max-w-4xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 border border-slate-800">
        
        {/* Panel Izquierdo Branding */}
        <div className="md:col-span-5 bg-gradient-to-b from-blue-600 to-indigo-700 text-white p-8 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/15 px-3 py-1.5 rounded-full text-xs font-semibold tracking-wide mb-6">
              <Cloud className="w-4 h-4" /> CLOUD POS + OFFLINE FIRST
            </div>
            <h1 className="text-3xl font-black tracking-tight leading-tight">FactuVentas POS Pro</h1>
            <p className="text-blue-100 text-sm mt-3 leading-relaxed">
              Punto de venta multi-caja con balanza EAN-13, pagos mixtos, promociones automáticas, cuenta corriente, arqueo ciego y facturación ARCA.
            </p>
          </div>

          <div className="space-y-3 my-8 text-xs text-blue-100">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Sincronización Supabase + Modo Local
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Control de permisos granulares por cajero
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Comprobantes térmicos y WhatsApp directo
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              Cola de cartelería y alertas de vencimiento
            </div>
          </div>

          <div className="bg-black/25 rounded-2xl p-4 text-xs border border-white/10">
            <div className="font-semibold text-white mb-1 flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-emerald-300" /> Estado Supabase Nube:
            </div>
            <p className="text-blue-100">
              {isSupabaseConfigured
                ? 'Conectado a la nube Supabase'
                : 'Modo Offline-First activo (LocalStorage)'}
            </p>
          </div>
        </div>

        {/* Panel Derecho Formularios */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center bg-white dark:bg-slate-900">
          {/* Tabs */}
          <div className="flex border-b border-slate-200 dark:border-slate-800 mb-6 gap-2">
            <button
              onClick={() => setActiveTab('pin')}
              className={`pb-3 px-3 text-sm font-bold border-b-2 transition ${
                activeTab === 'pin'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Acceso Rápido PIN
            </button>
            <button
              onClick={() => setActiveTab('register')}
              className={`pb-3 px-3 text-sm font-semibold border-b-2 transition ${
                activeTab === 'register'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Registrar Comercio
            </button>
          </div>

          {/* TAB: ACCESO RÁPIDO CON PIN */}
          {activeTab === 'pin' && (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  ID de Comercio
                </label>
                <div className="relative">
                  <Store className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={pinCommerceId}
                    onChange={e => setPinCommerceId(e.target.value)}
                    required
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-mono text-sm focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  Usuario / Cajero
                </label>
                <select
                  value={selectedUserId}
                  onChange={e => setSelectedUserId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm focus:ring-2 focus:ring-blue-500"
                >
                  {db.users.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role === 'admin' ? 'Administrador' : 'Cajero'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  PIN de Acceso
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="password"
                    maxLength={6}
                    value={pinCode}
                    onChange={e => setPinCode(e.target.value)}
                    placeholder="••••"
                    required
                    autoFocus
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-mono text-lg tracking-widest text-center focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex justify-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUserId('u-admin');
                      setPinCode('1234');
                    }}
                    className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  >
                    Demo Admin: 1234
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedUserId('u-cajero1');
                      setPinCode('0000');
                    }}
                    className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                  >
                    Demo Cajero: 0000
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-600/20 transition flex items-center justify-center gap-2 mt-2"
              >
                <LogIn className="w-4 h-4" />
                {loading ? 'Verificando...' : 'Abrir Terminal de Caja'}
              </button>
            </form>
          )}

          {/* TAB: REGISTRO DE COMERCIO */}
          {activeTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    ID Comercio (slug)
                  </label>
                  <input
                    type="text"
                    value={regId}
                    onChange={e => setRegId(e.target.value)}
                    placeholder="ej: mi-kiosco"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Nombre Comercio
                  </label>
                  <input
                    type="text"
                    value={regName}
                    onChange={e => setRegName(e.target.value)}
                    placeholder="ej: Kiosco Belgrano"
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    Rubro
                  </label>
                  <select
                    value={regCategory}
                    onChange={e => setRegCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm"
                  >
                    <option value="Autoservicio / Almacén">Autoservicio / Almacén</option>
                    <option value="Kiosco / Drugstore">Kiosco / Drugstore</option>
                    <option value="Fiambrería / Carnicería">Fiambrería / Carnicería</option>
                    <option value="Verdulería">Verdulería</option>
                    <option value="Otro">Otro comercio</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                    PIN Admin Inicial
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    value={regPin}
                    onChange={e => setRegPin(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-mono text-sm text-center"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-1">
                  Email Administrador
                </label>
                <input
                  type="email"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  placeholder="admin@comercio.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg transition flex items-center justify-center gap-2 mt-4"
              >
                <ShieldCheck className="w-4 h-4" /> Crear y Habilitar Comercio
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
