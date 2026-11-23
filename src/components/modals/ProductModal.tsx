import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import { Package, Save, Scale } from 'lucide-react';
import type { Product } from '../../types';

export const ProductModal: React.FC = () => {
  const { modals, closeModal, db, updateDB, addAuditLog, showToast } = useApp();
  const isOpen = Boolean(modals.product?.isOpen);
  const editingProduct: Product | undefined = modals.product?.data;

  const [form, setForm] = useState<Partial<Product>>({
    code: '',
    name: '',
    dept: 'Almacén',
    supplier: '',
    cost: 0,
    price: 0,
    wholesale: 0,
    stock: 0,
    minStock: 5,
    weighable: false,
    expiry: '',
    wholesaleMinQty: 0
  });

  useEffect(() => {
    if (isOpen) {
      if (editingProduct) {
        setForm({ ...editingProduct });
      } else {
        setForm({
          code: '',
          name: '',
          dept: 'Almacén',
          supplier: '',
          cost: 0,
          price: 0,
          wholesale: 0,
          stock: 0,
          minStock: 5,
          weighable: false,
          expiry: '',
          wholesaleMinQty: 0
        });
      }
    }
  }, [isOpen, editingProduct]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code || !form.name || !form.price || form.price <= 0) {
      showToast('Por favor completa código, nombre y precio de venta válido.', 'warning');
      return;
    }

    // Comprobar código duplicado
    const duplicate = db.products.find(
      p => p.code.toLowerCase() === form.code?.toLowerCase() && p.id !== editingProduct?.id
    );
    if (duplicate) {
      showToast('Ya existe un producto con ese código de barras o PLU.', 'error');
      return;
    }

    if (editingProduct) {
      const oldPrice = editingProduct.price;
      const isPriceChanged = oldPrice !== form.price;

      updateDB(prev => ({
        ...prev,
        products: prev.products.map(p =>
          p.id === editingProduct.id
            ? ({
                ...p,
                ...form,
                pendingSign: isPriceChanged ? true : p.pendingSign
              } as Product)
            : p
        )
      }));
      addAuditLog('Producto modificado', `${form.name} (Cód: ${form.code})`);
      showToast('Producto actualizado correctamente', 'success');
    } else {
      const newProduct: Product = {
        id: `p-${Date.now()}`,
        code: form.code || '',
        name: form.name || '',
        dept: form.dept || 'Almacén',
        supplier: form.supplier || '',
        cost: Number(form.cost) || 0,
        price: Number(form.price) || 0,
        wholesale: Number(form.wholesale) || Number(form.price),
        stock: Number(form.stock) || 0,
        minStock: Number(form.minStock) || 5,
        weighable: Boolean(form.weighable),
        expiry: form.expiry || '',
        pendingSign: true,
        wholesaleMinQty: Number(form.wholesaleMinQty) || 0
      };

      updateDB(prev => ({
        ...prev,
        products: [newProduct, ...prev.products]
      }));
      addAuditLog('Producto creado', `${newProduct.name} (Cód: ${newProduct.code})`);
      showToast('Producto registrado exitosamente', 'success');
    }

    closeModal('product');
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('product')}
      title={editingProduct ? 'Editar Producto' : 'Nuevo Producto'}
      icon={<Package className="w-5 h-5 text-blue-600" />}
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Código de Barras / PLU</label>
            <input
              type="text"
              value={form.code}
              onChange={e => setForm({ ...form, code: e.target.value })}
              placeholder="ej: 77912345001"
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Rubro / Departamento</label>
            <input
              type="text"
              value={form.dept}
              onChange={e => setForm({ ...form, dept: e.target.value })}
              placeholder="Almacén, Lácteos, Fiambrería..."
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-500 mb-1">Nombre del Producto</label>
          <input
            type="text"
            value={form.name}
            onChange={e => setForm({ ...form, name: e.target.value })}
            placeholder="ej: Galletitas Oreo Rellenas 118g"
            required
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Precio Costo ($)</label>
            <input
              type="number"
              step="any"
              value={form.cost || ''}
              onChange={e => setForm({ ...form, cost: parseFloat(e.target.value) || 0 })}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-right"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Precio Venta Minorista ($)</label>
            <input
              type="number"
              step="any"
              value={form.price || ''}
              onChange={e => setForm({ ...form, price: parseFloat(e.target.value) || 0 })}
              placeholder="0.00"
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-blue-600 dark:text-blue-400 text-right"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Precio Mayorista ($)</label>
            <input
              type="number"
              step="any"
              value={form.wholesale || ''}
              onChange={e => setForm({ ...form, wholesale: parseFloat(e.target.value) || 0 })}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-purple-600 dark:text-purple-400 text-right"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Stock Actual</label>
            <input
              type="number"
              step="any"
              value={form.stock || ''}
              onChange={e => setForm({ ...form, stock: parseFloat(e.target.value) || 0 })}
              placeholder="0"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-center"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Stock Mínimo (Alerta)</label>
            <input
              type="number"
              step="any"
              value={form.minStock || ''}
              onChange={e => setForm({ ...form, minStock: parseFloat(e.target.value) || 5 })}
              placeholder="5"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-center"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Fecha Vencimiento</label>
            <input
              type="date"
              value={form.expiry || ''}
              onChange={e => setForm({ ...form, expiry: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Proveedor / Distribuidor</label>
            <input
              type="text"
              value={form.supplier}
              onChange={e => setForm({ ...form, supplier: e.target.value })}
              placeholder="ej: Mastellone, Molinos..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">Mínimo para Mayorista (u.)</label>
            <input
              type="number"
              value={form.wholesaleMinQty || ''}
              onChange={e => setForm({ ...form, wholesaleMinQty: parseInt(e.target.value, 10) || 0 })}
              placeholder="0 (inactivo)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-center"
            />
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={form.weighable}
              onChange={e => setForm({ ...form, weighable: e.target.checked })}
              className="rounded text-blue-600"
            />
            <span className="flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-blue-500" /> Producto pesable por balanza (se cobra por Kilogramo)
            </span>
          </label>
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-500/20 transition flex items-center justify-center gap-2 mt-4"
        >
          <Save className="w-4 h-4" /> {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
        </button>
      </form>
    </ModalWrapper>
  );
};
