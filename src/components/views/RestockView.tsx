import React from 'react';
import { useApp } from '../../context/AppContext';
import { Truck, Download } from 'lucide-react';
import { formatMoney } from '../../services/printer';

export const RestockView: React.FC = () => {
  const { db, showToast } = useApp();

  // Filtrar productos con stock menor o igual al mínimo
  const lowStockProducts = db.products.filter(p => p.stock <= p.minStock);

  // Agrupar por proveedor
  const bySupplier: Record<string, typeof lowStockProducts> = {};
  lowStockProducts.forEach(p => {
    const sup = p.supplier || 'Sin Proveedor Asignado';
    if (!bySupplier[sup]) bySupplier[sup] = [];
    bySupplier[sup].push(p);
  });

  const suppliers = Object.keys(bySupplier);

  const handleExportList = (supplier: string) => {
    const items = bySupplier[supplier];
    const text = items
      .map(i => `• ${i.name} (Cód: ${i.code}) - Stock actual: ${i.stock}, Mínimo: ${i.minStock}`)
      .join('\n');
    const header = `📋 LISTA DE REPOSICIÓN - PROVEEDOR: ${supplier}\nFecha: ${new Date().toLocaleDateString('es-AR')}\n\n`;
    
    navigator.clipboard.writeText(header + text).then(() => {
      showToast(`Lista de "${supplier}" copiada al portapapeles.`, 'success');
    });
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
            <Truck className="w-6 h-6 text-blue-600" />
            Lista de Reposición Automática por Proveedor
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Detecta automáticamente los artículos bajo punto de pedido agrupados por distribuidor.
          </p>
        </div>
      </div>

      {suppliers.length === 0 ? (
        <div className="enterprise-card p-12 text-center text-slate-400 text-sm">
          ¡Excelente! Todos los productos están por encima de su stock mínimo de seguridad.
        </div>
      ) : (
        <div className="space-y-6">
          {suppliers.map(sup => {
            const items = bySupplier[sup];
            const estCost = items.reduce((acc, i) => acc + (i.minStock - i.stock) * i.cost, 0);

            return (
              <div key={sup} className="enterprise-card p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                      {sup}
                    </h3>
                    <div className="text-xs text-slate-400">
                      {items.length} productos a reponer • Costo estimado reposición: {formatMoney(Math.max(0, estCost))}
                    </div>
                  </div>
                  <button
                    onClick={() => handleExportList(sup)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 font-bold text-xs rounded-lg transition"
                  >
                    <Download className="w-3.5 h-3.5" /> Copiar Pedido
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
                    <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] uppercase font-bold text-slate-400">
                      <tr>
                        <th className="px-3 py-2">Código</th>
                        <th className="px-3 py-2">Producto</th>
                        <th className="px-3 py-2 text-center">Stock Actual</th>
                        <th className="px-3 py-2 text-center">Stock Mínimo</th>
                        <th className="px-3 py-2 text-center">A Reponer Sugerido</th>
                        <th className="px-3 py-2 text-right">Costo Unit.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {items.map(p => (
                        <tr key={p.id}>
                          <td className="px-3 py-2 font-mono text-slate-500">{p.code}</td>
                          <td className="px-3 py-2 font-bold text-slate-800 dark:text-white">{p.name}</td>
                          <td className="px-3 py-2 text-center font-mono font-bold text-rose-600">
                            {p.stock}
                          </td>
                          <td className="px-3 py-2 text-center font-mono text-slate-500">{p.minStock}</td>
                          <td className="px-3 py-2 text-center font-mono font-bold text-blue-600">
                            {Math.max(1, p.minStock - p.stock)}
                          </td>
                          <td className="px-3 py-2 text-right font-mono text-slate-500">
                            {formatMoney(p.cost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
