import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  ShieldCheck,
  UserPlus,
  Building2,
  Database as DbIcon,
  Download,
  Upload,
  Lock,
  Code2
} from 'lucide-react';
import { PERMISSION_LABELS } from '../../config/constants';
import type { PermissionKey, User } from '../../types';
import { exportBackup, importBackup, exportAuditCSV } from '../../services/storage';

export const AdminView: React.FC = () => {
  const { db, updateDB, addAuditLog, commerceId, openModal, showToast } = useApp();

  const [newBranchName, setNewBranchName] = useState('');
  const [settingsForm, setSettingsForm] = useState({ ...db.settings });

  const handleToggleUserPerm = (user: User, permKey: PermissionKey) => {
    if (user.role === 'admin') {
      showToast('No se pueden revocar permisos del administrador principal.', 'warning');
      return;
    }

    const updatedPermissions = {
      ...user.permissions,
      [permKey]: !user.permissions[permKey]
    };

    updateDB(prev => ({
      ...prev,
      users: prev.users.map(u => (u.id === user.id ? { ...u, permissions: updatedPermissions } : u))
    }));
    addAuditLog('Permisos de usuario actualizados', `${user.name} · ${permKey}`);
  };

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim()) return;

    const branch = {
      id: `branch-${Date.now()}`,
      name: newBranchName.trim(),
      createdAt: new Date().toISOString()
    };

    updateDB(prev => ({
      ...prev,
      branches: [...(prev.branches || []), branch]
    }));
    addAuditLog('Sucursal creada', branch.name);
    setNewBranchName('');
    showToast('Sucursal creada exitosamente', 'success');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateDB(prev => ({
      ...prev,
      settings: { ...prev.settings, ...settingsForm }
    }));
    addAuditLog('Configuración general actualizada', `PV: ${settingsForm.ptoVta} · CUIT: ${settingsForm.cuit}`);
    showToast('Configuración del comercio guardada', 'success');
  };

  const handleFileRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!window.confirm('La restauración reemplazará los datos actuales del comercio. ¿Deseas continuar?')) {
      e.target.value = '';
      return;
    }

    try {
      const restored = await importBackup(file, commerceId);
      updateDB(() => restored);
      addAuditLog('Copia de seguridad restaurada', file.name);
      showToast('Copia de seguridad restaurada exitosamente.', 'success');
    } catch (err: any) {
      showToast(err.message || 'Error al restaurar el archivo.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const copySupabaseSql = () => {
    const sql = `-- FactuVentas: tabla de sincronización con aislamiento multi-comercio
create table if not exists public.comercios_estado (
  commerce_id text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.comercios_estado enable row level security;
revoke all on public.comercios_estado from anon;
grant select, insert, update on public.comercios_estado to authenticated;
create policy "factuventas_comercio_select" on public.comercios_estado for select to authenticated
  using (commerce_id = (auth.jwt() -> 'app_metadata' ->> 'commerce_id'));
create policy "factuventas_comercio_insert" on public.comercios_estado for insert to authenticated
  with check (commerce_id = (auth.jwt() -> 'app_metadata' ->> 'commerce_id'));
create policy "factuventas_comercio_update" on public.comercios_estado for update to authenticated
  using (commerce_id = (auth.jwt() -> 'app_metadata' ->> 'commerce_id'))
  with check (commerce_id = (auth.jwt() -> 'app_metadata' ->> 'commerce_id'));
`;
    navigator.clipboard.writeText(sql).then(() => {
      showToast('SQL con RLS por comercio copiado al portapapeles.', 'success');
    });
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      <div>
        <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-blue-600" />
          Panel de Administración & Seguridad
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Control de roles, sucursales, auditoría, configuración fiscal ARCA y copias de seguridad.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* COLUMNA IZQUIERDA: USUARIOS Y PERMISOS (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="enterprise-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-slate-800 dark:text-white text-base">
                  Cajeros & Matriz de Permisos
                </h3>
                <p className="text-xs text-slate-400">
                  Control granular de accesos por usuario
                </p>
              </div>
              <button
                onClick={() => openModal('cashier')}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-md transition"
              >
                <UserPlus className="w-4 h-4" /> Agregar Cajero
              </button>
            </div>

            <div className="space-y-4">
              {db.users.map(u => (
                <div key={u.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-bold text-sm text-slate-800 dark:text-white">
                        {u.name}
                      </span>
                      <span className="ml-2 text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                        {u.role === 'admin' ? 'Administrador' : 'Cajero'}
                      </span>
                    </div>
                  </div>

                  {u.role !== 'admin' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                      {(Object.keys(PERMISSION_LABELS) as PermissionKey[]).map(perm => (
                        <label key={perm} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(u.permissions?.[perm])}
                            onChange={() => handleToggleUserPerm(u, perm)}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-slate-600 dark:text-slate-300">
                            {PERMISSION_LABELS[perm]}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Configuración de Datos Fiscales ARCA */}
          <div className="enterprise-card p-5 space-y-4">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-base">
              Datos Fiscales & ARCA (Factura Electrónica)
            </h3>
            <form onSubmit={handleSaveSettings} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Nombre Comercial</label>
                  <input
                    type="text"
                    value={settingsForm.commerceName}
                    onChange={e => setSettingsForm({ ...settingsForm, commerceName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">CUIT Comercio</label>
                  <input
                    type="text"
                    value={settingsForm.cuit}
                    onChange={e => setSettingsForm({ ...settingsForm, cuit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Punto de Venta</label>
                  <input
                    type="number"
                    value={settingsForm.ptoVta}
                    onChange={e => setSettingsForm({ ...settingsForm, ptoVta: parseInt(e.target.value, 10) || 1 })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Condición IVA</label>
                  <select
                    value={settingsForm.ivaCond}
                    onChange={e => setSettingsForm({ ...settingsForm, ivaCond: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  >
                    <option value="Monotributo">Monotributo</option>
                    <option value="Responsable Inscripto">Responsable Inscripto</option>
                    <option value="Exento">Exento</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Ancho Comprobante</label>
                  <select
                    value={settingsForm.printWidth || '80mm'}
                    onChange={e => setSettingsForm({ ...settingsForm, printWidth: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  >
                    <option value="80mm">80 mm (Térmico Estándar)</option>
                    <option value="58mm">58 mm (Térmico Chico)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-sm transition"
              >
                Guardar Parámetros Fiscales
              </button>
            </form>
          </div>
        </div>

        {/* COLUMNA DERECHA: SUCURSALES, BACKUPS, AUDITORÍA (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Sucursales */}
          <div className="enterprise-card p-5 space-y-4">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-500" /> Sucursales / Cajas Registradas
            </h3>
            <form onSubmit={handleAddBranch} className="flex gap-2">
              <input
                type="text"
                value={newBranchName}
                onChange={e => setNewBranchName(e.target.value)}
                placeholder="Nombre de sucursal..."
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-slate-800 text-white font-bold text-xs rounded-xl"
              >
                + Agregar
              </button>
            </form>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {db.branches.map(b => (
                <div key={b.id} className="py-2 flex justify-between items-center">
                  <span className="font-bold text-slate-700 dark:text-slate-300">{b.name}</span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(b.createdAt).toLocaleDateString('es-AR')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Copias de Seguridad */}
          <div className="enterprise-card p-5 space-y-4">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm flex items-center gap-2">
              <DbIcon className="w-4 h-4 text-emerald-500" /> Respaldos & Restauración
            </h3>
            <p className="text-xs text-slate-400">
              Descarga un archivo JSON con todos los productos, ventas y movimientos para resguardar la información.
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => exportBackup(commerceId, db)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
              >
                <Download className="w-4 h-4" /> Descargar Copia de Seguridad (.json)
              </button>

              <label className="w-full py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition">
                <Upload className="w-4 h-4" /> Restaurar desde Archivo (.json)
                <input type="file" accept=".json" onChange={handleFileRestore} className="hidden" />
              </label>
            </div>
          </div>

          {/* Pista de Auditoría */}
          <div className="enterprise-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-slate-800 dark:text-white text-sm flex items-center gap-2">
                <Lock className="w-4 h-4 text-purple-500" /> Pista de Auditoría
              </h3>
              <button
                onClick={() => exportAuditCSV(db.auditLog || [], commerceId)}
                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> Exportar CSV
              </button>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto text-xs">
              {(db.auditLog || []).slice(0, 15).map(a => (
                <div key={a.id} className="py-1.5">
                  <div className="flex justify-between font-bold text-slate-700 dark:text-slate-300 text-[11px]">
                    <span>{a.action}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(a.date).toLocaleTimeString('es-AR')}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">{a.user} • {a.detail}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Scripts Supabase */}
          <div className="enterprise-card p-5 space-y-3">
            <h3 className="font-extrabold text-slate-800 dark:text-white text-sm flex items-center gap-2">
              <Code2 className="w-4 h-4 text-blue-500" /> SQL para Supabase Nube
            </h3>
            <p className="text-xs text-slate-400">
              Copia el esquema SQL con Row Level Security (RLS) para configurar tu proyecto Supabase.
            </p>
            <button
              onClick={copySupabaseSql}
              className="w-full py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-xl transition"
            >
              Copiar Esquema SQL RLS
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
