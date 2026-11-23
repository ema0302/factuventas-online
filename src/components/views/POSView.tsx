import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Search,
  Scale,
  Camera,
  Tag,
  Trash2,
  Plus,
  Minus,
  PauseCircle,
  PlayCircle,
  CreditCard,
  UserCheck,
  UserX,
  AlertCircle,
  Layers,
  Sparkles
} from 'lucide-react';
import type { Product } from '../../types';
import { parseScaleBarcode } from '../../services/scaleParser';
import { formatMoney } from '../../services/printer';

export const POSView: React.FC = () => {
  const {
    db,
    cart,
    addToCart,
    updateCartQty,
    removeCartItem,
    clearCart,
    toggleItemWholesale,
    cartSummary,
    selectedCustomer,
    setSelectedCustomer,
    parkCurrentTicket,
    parkedTickets,
    resumeParkedTicket,
    deleteParkedTicket,
    manualDiscountPct,
    setManualDiscountPct,
    hasPerm,
    openModal,
    showToast
  } = useApp();

  const [searchInput, setSearchInput] = useState('');
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const searchRef = useRef<HTMLInputElement>(null);

  // Quick manual item state
  const [manualName, setManualName] = useState('Varios / Venta Rápida');
  const [manualPrice, setManualPrice] = useState('');

  // Auto-focus al iniciar
  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  // Manejo de búsqueda en tiempo real
  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    const q = val.trim().toLowerCase();
    if (!q) {
      setSearchResults([]);
      return;
    }

    const matches = db.products.filter(
      p =>
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.dept.toLowerCase().includes(q)
    );
    setSearchResults(matches.slice(0, 8));
  };

  // Procesar código de barra o Enter en la búsqueda
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = searchInput.trim();
    if (!raw) return;

    // 1. Probar parser de balanza EAN-13
    const scaleRes = parseScaleBarcode(raw, db.products, db.settings.scaleMode);
    if (scaleRes.matched && scaleRes.product && scaleRes.qty) {
      openModal('quantity', { product: scaleRes.product, initialQty: scaleRes.qty });
      setSearchInput('');
      setSearchResults([]);
      return;
    }

    // 2. Coincidencia exacta por código
    const exact = db.products.find(p => p.code === raw || p.code.toLowerCase() === raw.toLowerCase());
    if (exact) {
      openModal('quantity', { product: exact, initialQty: 1 });
      setSearchInput('');
      setSearchResults([]);
      return;
    }

    // 3. Si hay un único resultado en la búsqueda
    if (searchResults.length === 1) {
      openModal('quantity', { product: searchResults[0], initialQty: 1 });
      setSearchInput('');
      setSearchResults([]);
      return;
    }

    if (searchResults.length > 1) {
      showToast('Selecciona uno de los productos de la lista', 'info');
      return;
    }

    showToast(`No se encontró el producto con código: ${raw}`, 'warning');
  };

  const handleAddManualItem = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(manualPrice);
    if (!price || price <= 0) {
      showToast('Ingresa un precio válido mayor a 0', 'warning');
      return;
    }
    const virtualProduct: Product = {
      id: `manual-${Date.now()}`,
      code: 'VAR',
      name: manualName || 'Venta Manual Rápida',
      dept: 'Varios',
      supplier: 'Interno',
      cost: +(price * 0.7).toFixed(2),
      price,
      wholesale: price,
      stock: 999,
      minStock: 0,
      weighable: false,
      expiry: '',
      pendingSign: false
    };
    addToCart(virtualProduct, 1);
    setManualPrice('');
    showToast('Artículo manual agregado al ticket', 'success');
  };

  return (
    <div className="w-full px-2 sm:px-4 lg:px-6 py-2.5 flex-1 flex flex-col">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch flex-1">
        
        {/* COLUMNA IZQUIERDA: BÚSQUEDA, ATRIBUTOS Y COBRO RÁPIDO (4-5 Cols) */}
        <div className="lg:col-span-5 xl:col-span-4 space-y-4 flex flex-col">
          
          {/* Barra de Búsqueda y Lectores */}
          <div className="enterprise-card p-4">
            <form onSubmit={handleSearchSubmit} className="relative">
              <div className="relative flex items-center">
                <Search className="w-5 h-5 absolute left-3.5 text-slate-400 pointer-events-none" />
                <input
                  ref={searchRef}
                  type="text"
                  value={searchInput}
                  onChange={e => handleSearchChange(e.target.value)}
                  placeholder="Escaneá código de barras, balanza o escribí nombre..."
                  className="w-full pl-11 pr-24 py-3 rounded-xl border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:bg-white dark:focus:bg-slate-900 transition"
                />
                <button
                  type="submit"
                  className="absolute right-2 px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
                >
                  Agregar
                </button>
              </div>

              {/* Dropdown de resultados de búsqueda */}
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-30 divide-y divide-slate-100 dark:divide-slate-800">
                  {searchResults.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        openModal('quantity', { product: p, initialQty: 1 });
                        setSearchInput('');
                        setSearchResults([]);
                        searchRef.current?.focus();
                      }}
                      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-blue-50 dark:hover:bg-blue-950/40 text-left transition"
                    >
                      <div>
                        <div className="font-bold text-slate-800 dark:text-white text-sm">
                          {p.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          Cód: {p.code} • {p.dept} • Stock: {p.stock} {p.weighable ? 'Kg' : 'u.'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-blue-600 dark:text-blue-400 text-sm">
                          {formatMoney(p.price)}
                        </div>
                        <div className="text-[11px] text-purple-600 dark:text-purple-400">
                          May: {formatMoney(p.wholesale)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </form>

            {/* Accesos de Periféricos & Simuladores */}
            <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => openModal('scaleSimulator')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition"
              >
                <Scale className="w-3.5 h-3.5 text-blue-500" />
                Simulador Balanza
              </button>

              <button
                type="button"
                onClick={() => openModal('cameraScanner')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition"
              >
                <Camera className="w-3.5 h-3.5 text-emerald-500" />
                Cámara Web / QR
              </button>

              <button
                type="button"
                onClick={() => openModal('priceChecker')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 transition"
              >
                <Tag className="w-3.5 h-3.5 text-purple-500" />
                Verificador de Precios
              </button>
            </div>
          </div>

          {/* Venta Rápida Manual */}
          <div className="enterprise-card p-4">
            <h4 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 mb-2">
              Cobro Rápido / Importe Libre
            </h4>
            <form onSubmit={handleAddManualItem} className="flex gap-2">
              <input
                type="text"
                value={manualName}
                onChange={e => setManualName(e.target.value)}
                placeholder="Concepto (ej. Fotocopias)"
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
              />
              <input
                type="number"
                step="any"
                value={manualPrice}
                onChange={e => setManualPrice(e.target.value)}
                placeholder="$ Monto"
                className="w-28 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-right"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 text-white text-xs font-bold rounded-lg transition"
              >
                + Cargar
              </button>
            </form>
          </div>

          {/* Tickets en Espera */}
          {parkedTickets.length > 0 && (
            <div className="enterprise-card p-4 bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40">
              <h4 className="text-xs font-bold uppercase text-amber-800 dark:text-amber-300 mb-2.5 flex items-center gap-1.5">
                <PauseCircle className="w-4 h-4" /> Tickets en Espera ({parkedTickets.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {parkedTickets.map(pt => (
                  <div
                    key={pt.id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800 text-xs shadow-xs"
                  >
                    <div>
                      <span className="font-bold">{pt.date}</span>
                      <span className="text-slate-400 ml-1">({pt.cart.length} art.)</span>
                    </div>
                    <button
                      onClick={() => resumeParkedTicket(pt.id)}
                      className="text-emerald-600 hover:text-emerald-700 font-bold"
                      title="Reanudar ticket"
                    >
                      <PlayCircle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteParkedTicket(pt.id)}
                      className="text-rose-500 hover:text-rose-600"
                      title="Descartar ticket"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* COLUMNA DERECHA: TICKET DE VENTA & TOTALES (7-8 Cols) */}
        <div className="lg:col-span-7 xl:col-span-8 enterprise-card p-4 sm:p-5 flex flex-col justify-between min-h-[calc(100vh-125px)]">
          
          <div>
            {/* Cabecera del Ticket */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
              <div>
                <h3 className="font-extrabold text-slate-800 dark:text-white text-base">
                  Ticket de Venta
                </h3>
                <div className="text-xs text-slate-400">
                  {cart.length} productos cargados
                </div>
              </div>

              {/* Selector de Cliente / Cuenta Corriente */}
              <div className="flex items-center gap-1">
                {selectedCustomer ? (
                  <div className="flex items-center gap-1.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 px-2.5 py-1 rounded-lg text-xs font-bold">
                    <UserCheck className="w-3.5 h-3.5" />
                    <span className="max-w-[120px] truncate">{selectedCustomer.name}</span>
                    <button
                      onClick={() => setSelectedCustomer(null)}
                      className="text-slate-400 hover:text-rose-500 ml-1"
                    >
                      <UserX className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <select
                    value=""
                    onChange={e => {
                      const c = db.customers.find(x => x.id === e.target.value);
                      if (c) setSelectedCustomer(c);
                    }}
                    className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium"
                  >
                    <option value="">Asignar Cliente (Fiado)...</option>
                    {db.customers.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Saldo: {formatMoney(c.balance)})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {/* Listado de Productos en Carrito */}
            <div className="overflow-y-auto flex-1 min-h-[320px] max-h-[calc(100vh-360px)] divide-y divide-slate-100 dark:divide-slate-800 pr-1">
              {cartSummary.enriched.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                  El carrito está vacío.<br />Escaneá un código o hacé clic en los productos para comenzar.
                </div>
              ) : (
                cartSummary.enriched.map(item => (
                  <div key={item.product.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-800 dark:text-white text-xs truncate">
                        {item.product.name}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span>{formatMoney(item.effectivePrice)}</span>
                        {item.isWholesale && (
                          <span className="text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-1.5 rounded">
                            MAYORISTA
                          </span>
                        )}
                        {item.promoName && (
                          <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 rounded flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" /> {item.promoName}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Controles de Cantidad */}
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateCartQty(item.product.id, item.qty - (item.product.weighable ? 0.1 : 1))}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 transition"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal('quantity', { product: item.product, initialQty: item.qty, isEditingCart: true })}
                        className="font-mono font-bold text-xs min-w-10 px-1 py-0.5 text-center rounded bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-300 transition"
                        title="Clic para cambiar cantidad o importe en pesos"
                      >
                        {item.qty} {item.product.weighable ? 'Kg' : ''}
                      </button>
                      <button
                        onClick={() => updateCartQty(item.product.id, item.qty + (item.product.weighable ? 0.1 : 1))}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 transition"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Subtotal del Item */}
                    <div className="text-right w-20">
                      <div className="font-extrabold text-slate-900 dark:text-white text-xs font-mono">
                        {formatMoney(item.total)}
                      </div>
                      {item.discount > 0 && (
                        <div className="text-[10px] text-emerald-600 line-through">
                          {formatMoney(item.subtotal)}
                        </div>
                      )}
                    </div>

                    {/* Opciones */}
                    <div className="flex items-center gap-1">
                      {hasPerm('descuentos') && (
                        <button
                          onClick={() => toggleItemWholesale(item.product.id)}
                          className={`p-1 rounded text-[10px] font-bold ${
                            item.isWholesale ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-purple-600'
                          }`}
                          title="Alternar precio mayorista"
                        >
                          <Layers className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => removeCartItem(item.product.id)}
                        className="p-1 text-slate-300 hover:text-rose-500 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Bloque de Totales y Cobro */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 mt-4">
            
            {/* Desglose Subtotal & Promos */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal Bruto:</span>
                <span className="font-mono">{formatMoney(cartSummary.subtotal)}</span>
              </div>

              {cartSummary.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-bold">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Ahorro en Promociones:
                  </span>
                  <span className="font-mono">-{formatMoney(cartSummary.discount)}</span>
                </div>
              )}

              {/* Descuento Manual si tiene permiso */}
              {hasPerm('descuentos') && (
                <div className="flex items-center justify-between text-slate-500 pt-1">
                  <span>Descuento Manual (%):</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={manualDiscountPct || ''}
                    onChange={e => setManualDiscountPct(parseFloat(e.target.value) || 0)}
                    placeholder="0%"
                    className="w-16 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-mono text-xs"
                  />
                </div>
              )}
            </div>

            {/* Gran Total */}
            <div className="p-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between shadow-lg shadow-blue-500/20">
              <div>
                <span className="text-xs uppercase font-extrabold text-blue-100 tracking-wider">
                  Total a Pagar
                </span>
                <div className="text-2xl font-black font-mono tracking-tight">
                  {formatMoney(cartSummary.total)}
                </div>
              </div>
              <CreditCard className="w-8 h-8 text-white/40" />
            </div>

            {/* Acciones Finales: Cobrar / Estacionar / Cancelar */}
            <div className="grid grid-cols-12 gap-2">
              <button
                type="button"
                onClick={parkCurrentTicket}
                disabled={cart.length === 0}
                className="col-span-3 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs rounded-xl transition disabled:opacity-50"
                title="Pausar y guardar ticket en espera"
              >
                Pausar
              </button>

              <button
                type="button"
                onClick={clearCart}
                disabled={cart.length === 0}
                className="col-span-2 py-2.5 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-xl transition disabled:opacity-50"
                title="Vaciar carrito"
              >
                <Trash2 className="w-4 h-4 mx-auto" />
              </button>

              <button
                type="button"
                onClick={() => openModal('checkout')}
                disabled={cart.length === 0}
                className="col-span-7 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-emerald-600/30 transition flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <CreditCard className="w-4 h-4" />
                COBRAR TICKET
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
