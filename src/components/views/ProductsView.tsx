import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Package,
  Plus,
  Search,
  ArrowUpDown,
  Edit2,
  Trash2,
  AlertTriangle,
  Scale
} from 'lucide-react';
import type { Product } from '../../types';
import { formatMoney } from '../../services/printer';

export const ProductsView: React.FC = () => {
  const { db, updateDB, addAuditLog, openModal, showToast, hasPerm } = useApp();

  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [stockFilter, setStockFilter] = useState<'ALL' | 'LOW' | 'OUT'>('ALL');

  const departments = Array.from(new Set(db.products.map(p => p.dept)));

  const filteredProducts = db.products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.code.toLowerCase().includes(search.toLowerCase()) ||
      p.supplier.toLowerCase().includes(search.toLowerCase());

    const matchesDept = selectedDept === 'ALL' || p.dept === selectedDept;

    let matchesStock = true;
    if (stockFilter === 'LOW') matchesStock = p.stock > 0 && p.stock <= p.minStock;
    if (stockFilter === 'OUT') matchesStock = p.stock <= 0;

    return matchesSearch && matchesDept && matchesStock;
  });

  const handleDeleteProduct = (p: Product) => {
    if (!hasPerm('productos_editar')) {
      showToast('No tenés permisos para eliminar productos.', 'error');
      return;
    }
    if (!window.confirm(`¿Estás seguro de eliminar el producto "${p.name}"?`)) return;

    updateDB(prev => ({
      ...prev,
      products: prev.products.filter(item => item.id !== p.id)
    }));
    addAuditLog('Producto eliminado', `${p.name} (Cód: ${p.code})`);
    showToast('Producto eliminado correctamente', 'info');
  };

  // KPIs de inventario
  const totalStockValue = db.products.reduce((acc, p) => acc + p.stock * p.cost, 0);
  const lowStockCount = db.products.filter(p => p.stock <= p.minStock).length;

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      
      {/* Barra Superior con KPIs y Botones de Acción */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Package className="w-6 h-6 text-blue-600" />
            Catálogo & Inventario de Productos
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Total: {db.products.length} productos registrados • Valor en stock: {formatMoney(totalStockValue)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasPerm('aumento_masivo') && (
            <button
              onClick={() => openModal('bulkPrice')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 transition"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Aumento Masivo
            </button>
          )}

          {hasPerm('productos_editar') && (
            <button
              onClick={() => openModal('product')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/20 transition"
            >
              <Plus className="w-4 h-4" />
              Nuevo Producto
            </button>
          )}
        </div>
      </div>

      {/* Filtros y Búsqueda */}
      <div className="enterprise-card p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por código, nombre o proveedor..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Filtro por Departamento */}
          <select
            value={selectedDept}
            onChange={e => setSelectedDept(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="ALL">Todos los rubros</option>
            {departments.map(d => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          {/* Filtro por Estado de Stock */}
          <select
            value={stockFilter}
            onChange={e => setStockFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
          >
            <option value="ALL">Todo el stock</option>
            <option value="LOW">Stock bajo ({lowStockCount})</option>
            <option value="OUT">Sin stock (0)</option>
          </select>
        </div>
      </div>

      {/* Tabla de Productos */}
      <div className="enterprise-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
            <thead className="bg-slate-50/75 dark:bg-slate-800/50 uppercase font-extrabold text-[10px] text-slate-400 tracking-wider">
              <tr>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Producto / Rubro</th>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3 text-right">Costo</th>
                <th className="px-4 py-3 text-right">Precio Minorista</th>
                <th className="px-4 py-3 text-right">Precio Mayorista</th>
                <th className="px-4 py-3 text-center">Stock Actual</th>
                <th className="px-4 py-3 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    No se encontraron productos que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filteredProducts.map(p => {
                  const isLow = p.stock <= p.minStock;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                      <td className="px-4 py-3 font-mono font-bold text-slate-600 dark:text-slate-400">
                        {p.code}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                          {p.name}
                          {p.weighable && (
                            <span title="Producto pesable por balanza" className="text-blue-500">
                              <Scale className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                          {p.dept}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{p.supplier || '-'}</td>
                      <td className="px-4 py-3 text-right font-mono text-slate-500">
                        {formatMoney(p.cost)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                        {formatMoney(p.price)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-purple-600 dark:text-purple-400">
                        {formatMoney(p.wholesale)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono font-bold text-[11px] ${
                            isLow
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                              : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                          }`}
                        >
                          {isLow && <AlertTriangle className="w-3 h-3" />}
                          {p.stock} {p.weighable ? 'Kg' : 'u.'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openModal('product', p)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                            title="Editar producto"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(p)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                            title="Eliminar producto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
