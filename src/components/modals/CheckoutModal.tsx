import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { ModalWrapper } from '../common/ModalWrapper';
import {
  CreditCard,
  DollarSign,
  QrCode,
  Users,
  CheckCircle2,
  Printer,
  ShieldCheck,
  Split,
  X
} from 'lucide-react';
import { CASH_BILLS } from '../../config/constants';
import type { PaymentBreakdown, Sale } from '../../types';
import { emitArcaInvoice } from '../../services/arca';
import { formatMoney, printThermalReceipt } from '../../services/printer';

type PaymentMode = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA' | 'CREDITO_FIADO' | 'MIXTO';

export const CheckoutModal: React.FC = () => {
  const {
    modals,
    closeModal,
    cartSummary,
    selectedCustomer,
    setSelectedCustomer,
    db,
    updateDB,
    addAuditLog,
    currentUser,
    clearCart,
    setLastSale,
    openModal,
    showToast
  } = useApp();

  const isOpen = Boolean(modals.checkout?.isOpen);
  const total = cartSummary.total;

  const [paymentMode, setPaymentMode] = useState<PaymentMode>('EFECTIVO');
  const [cardType, setCardType] = useState<'DEBITO' | 'CREDITO'>('DEBITO');

  // Montos
  const [cashAmount, setCashAmount] = useState<number>(0);
  const [debitAmount, setDebitAmount] = useState<number>(0);
  const [creditAmount, setCreditAmount] = useState<number>(0);
  const [transfAmount, setTransfAmount] = useState<number>(0);
  const [ccAmount, setCcAmount] = useState<number>(0);

  // ARCA State
  const [emitArca, setEmitArca] = useState(false);
  const [docType, setDocType] = useState('96'); // 96 = DNI, 80 = CUIT, 99 = Consumidor Final
  const [docNum, setDocNum] = useState('');

  const cashInputRef = useRef<HTMLInputElement>(null);

  // Inicializar al abrir
  useEffect(() => {
    if (isOpen) {
      setPaymentMode('EFECTIVO');
      setCardType('DEBITO');
      setCashAmount(total);
      setDebitAmount(0);
      setCreditAmount(0);
      setTransfAmount(0);
      setCcAmount(0);
      setEmitArca(false);
      setDocNum('');
      setTimeout(() => cashInputRef.current?.select(), 80);
    }
  }, [isOpen, total]);

  // Manejo de cambio de pestaña
  const handleSelectMode = (mode: PaymentMode) => {
    setPaymentMode(mode);
    if (mode === 'EFECTIVO') {
      setCashAmount(total);
      setDebitAmount(0);
      setCreditAmount(0);
      setTransfAmount(0);
      setCcAmount(0);
      setTimeout(() => cashInputRef.current?.select(), 50);
    } else if (mode === 'TARJETA') {
      setCashAmount(0);
      if (cardType === 'DEBITO') {
        setDebitAmount(total);
        setCreditAmount(0);
      } else {
        setDebitAmount(0);
        setCreditAmount(total);
      }
      setTransfAmount(0);
      setCcAmount(0);
    } else if (mode === 'TRANSFERENCIA') {
      setCashAmount(0);
      setDebitAmount(0);
      setCreditAmount(0);
      setTransfAmount(total);
      setCcAmount(0);
    } else if (mode === 'CREDITO_FIADO') {
      setCashAmount(0);
      setDebitAmount(0);
      setCreditAmount(0);
      setTransfAmount(0);
      setCcAmount(total);
    }
  };

  const handleToggleCardType = (type: 'DEBITO' | 'CREDITO') => {
    setCardType(type);
    if (type === 'DEBITO') {
      setDebitAmount(total);
      setCreditAmount(0);
    } else {
      setDebitAmount(0);
      setCreditAmount(total);
    }
  };

  const coveredAmount = cashAmount + debitAmount + creditAmount + transfAmount + ccAmount;
  const change = Math.max(0, cashAmount - (total - (debitAmount + creditAmount + transfAmount + ccAmount)));
  const pending = Math.max(0, +(total - coveredAmount).toFixed(2));

  const addCashBill = (bill: number) => {
    setCashAmount(prev => +(prev + bill));
  };

  const setExactCash = () => {
    setCashAmount(total);
  };

  // Manejo de atajos de teclado F1, F2, Esc en el modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        handleConfirmSale(true);
      } else if (e.key === 'F2') {
        e.preventDefault();
        handleConfirmSale(false);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeModal('checkout');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, coveredAmount, total, ccAmount, selectedCustomer, cashAmount, debitAmount, creditAmount, transfAmount]);

  const handleConfirmSale = async (autoPrint = false) => {
    if (coveredAmount < total - 0.01) {
      showToast(`Faltan cubrir ${formatMoney(pending)} para completar el pago.`, 'error');
      return;
    }

    if (ccAmount > 0) {
      if (!selectedCustomer) {
        showToast('Debes seleccionar un cliente para vender fiado (Cuenta Corriente).', 'error');
        return;
      }
      if (!selectedCustomer.unlimited && selectedCustomer.balance + ccAmount > selectedCustomer.limit) {
        showToast(`El cliente supera su límite de crédito de ${formatMoney(selectedCustomer.limit)}.`, 'error');
        return;
      }
    }

    // Validar stock disponible
    for (const item of cartSummary.enriched) {
      const prod = db.products.find(p => p.id === item.product.id);
      if (prod && !prod.weighable && item.qty > prod.stock) {
        showToast(`Stock insuficiente de ${prod.name}. Disponible: ${prod.stock}`, 'error');
        return;
      }
    }

    const nextTicketNumber = (db.sales?.[0]?.ticketNumber || 1000) + 1;

    const paymentMethods: PaymentBreakdown[] = [];
    if (cashAmount > 0) paymentMethods.push({ method: 'EFECTIVO', amount: Math.max(0, cashAmount - change) });
    if (debitAmount > 0) paymentMethods.push({ method: 'DEBITO', amount: debitAmount });
    if (creditAmount > 0) paymentMethods.push({ method: 'CREDITO', amount: creditAmount });
    if (transfAmount > 0) paymentMethods.push({ method: 'TRANSFERENCIA', amount: transfAmount });
    if (ccAmount > 0) paymentMethods.push({ method: 'CUENTA_CORRIENTE', amount: ccAmount });

    const saleRecord: Sale = {
      id: `sale-${Date.now()}`,
      ticketNumber: nextTicketNumber,
      date: new Date().toISOString(),
      items: cartSummary.enriched.map(i => ({
        productId: i.product.id,
        code: i.product.code,
        name: i.product.name,
        qty: i.qty,
        price: i.effectivePrice,
        originalPrice: i.product.price,
        cost: i.product.cost,
        wholesale: i.isWholesale,
        discount: i.discount,
        subtotal: i.total,
        promoApplied: i.promoName
      })),
      subtotal: cartSummary.subtotal,
      discount: cartSummary.discount,
      total: cartSummary.total,
      paymentMethods,
      change,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name,
      cashierId: currentUser?.id || 'cajero',
      cashierName: currentUser?.name || 'Cajero',
      arcaStatus: 'no_autorizada'
    };

    // Si se solicitó factura ARCA
    if (emitArca) {
      const arcaRes = await emitArcaInvoice(saleRecord, docType, docNum, db.settings);
      if (arcaRes.authorized && arcaRes.cae) {
        saleRecord.arcaStatus = 'autorizada';
        saleRecord.arca = {
          cae: arcaRes.cae,
          caeVto: arcaRes.caeVto || '',
          comprobante: arcaRes.comprobante || '',
          qrUrl: arcaRes.qrUrl || '',
          tipoComprobante: arcaRes.tipoComprobante || 'Factura B'
        };
      } else {
        showToast(arcaRes.error || 'No se emitió CAE fiscal.', 'warning');
      }
    }

    // Actualizar Base de Datos (Venta, Stock, Cuenta Corriente)
    updateDB(prev => {
      // 1. Descontar stock
      const updatedProducts = prev.products.map(p => {
        const cartItem = cartSummary.enriched.find(ci => ci.product.id === p.id);
        if (cartItem) {
          return { ...p, stock: +(p.stock - cartItem.qty).toFixed(3) };
        }
        return p;
      });

      // 2. Registrar movimientos de stock
      const newStockMovements = cartSummary.enriched.map(ci => ({
        id: `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        date: saleRecord.date,
        productId: ci.product.id,
        productName: ci.product.name,
        type: 'VENTA' as const,
        qty: -ci.qty,
        before: ci.product.stock,
        after: +(ci.product.stock - ci.qty).toFixed(3),
        detail: `Ticket #${saleRecord.ticketNumber}`
      }));

      // 3. Si hubo cargo a cuenta corriente
      let updatedCustomers = prev.customers;
      let newCCMovements = prev.ccMovements;
      if (ccAmount > 0 && selectedCustomer) {
        updatedCustomers = prev.customers.map(c =>
          c.id === selectedCustomer.id ? { ...c, balance: +(c.balance + ccAmount).toFixed(2) } : c
        );
        newCCMovements = [
          {
            id: `ccm-${Date.now()}`,
            date: saleRecord.date,
            customerId: selectedCustomer.id,
            customerName: selectedCustomer.name,
            type: 'CARGO',
            amount: ccAmount,
            detail: `Compra Ticket #${saleRecord.ticketNumber}`
          },
          ...prev.ccMovements
        ];
      }

      return {
        ...prev,
        products: updatedProducts,
        sales: [saleRecord, ...(prev.sales || [])],
        stockMovements: [...newStockMovements, ...(prev.stockMovements || [])].slice(0, 3000),
        customers: updatedCustomers,
        ccMovements: newCCMovements
      };
    });

    addAuditLog('Venta confirmada', `Ticket #${saleRecord.ticketNumber} · ${formatMoney(saleRecord.total)}`);
    setLastSale(saleRecord);
    closeModal('checkout');
    clearCart();

    if (autoPrint) {
      printThermalReceipt(saleRecord, db.settings);
      showToast('¡Venta completada e impresa!', 'success');
    } else {
      openModal('receipt', saleRecord);
      showToast('¡Venta completada con éxito!', 'success');
    }
  };

  return (
    <ModalWrapper
      isOpen={isOpen}
      onClose={() => closeModal('checkout')}
      title="Cobro de Venta"
      icon={<DollarSign className="w-5 h-5 text-emerald-500" />}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        
        {/* ENCABEZADO: TOTAL GIGANTE ESTILO ELEVENTA */}
        <div className="text-center py-2 border-b border-slate-100 dark:border-slate-800">
          <div className="text-xs uppercase font-extrabold text-slate-400 tracking-wider">
            Total a Cobrar ({cartSummary.enriched.length} {cartSummary.enriched.length === 1 ? 'artículo' : 'artículos'})
          </div>
          <div className="text-4xl sm:text-5xl font-black font-mono text-blue-600 dark:text-blue-400 mt-1 tracking-tight">
            {formatMoney(total)}
          </div>
        </div>

        {/* SELECTOR DE OPCIONES DE FORMAS DE PAGO (PESTAÑAS CON ICONOS) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          
          {/* Opción 1: Efectivo */}
          <button
            type="button"
            onClick={() => handleSelectMode('EFECTIVO')}
            className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
              paymentMode === 'EFECTIVO'
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25 ring-2 ring-blue-500/30 font-bold'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
            }`}
          >
            <DollarSign className={`w-6 h-6 ${paymentMode === 'EFECTIVO' ? 'text-white' : 'text-emerald-500'}`} />
            <span className="text-xs">Efectivo</span>
          </button>

          {/* Opción 2: Tarjeta */}
          <button
            type="button"
            onClick={() => handleSelectMode('TARJETA')}
            className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
              paymentMode === 'TARJETA'
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25 ring-2 ring-blue-500/30 font-bold'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
            }`}
          >
            <CreditCard className={`w-6 h-6 ${paymentMode === 'TARJETA' ? 'text-white' : 'text-blue-500'}`} />
            <span className="text-xs">Tarjeta</span>
          </button>

          {/* Opción 3: Transferencia */}
          <button
            type="button"
            onClick={() => handleSelectMode('TRANSFERENCIA')}
            className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
              paymentMode === 'TRANSFERENCIA'
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25 ring-2 ring-blue-500/30 font-bold'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
            }`}
          >
            <QrCode className={`w-6 h-6 ${paymentMode === 'TRANSFERENCIA' ? 'text-white' : 'text-cyan-500'}`} />
            <span className="text-xs">Transferencia</span>
          </button>

          {/* Opción 4: Crédito / Fiado */}
          <button
            type="button"
            onClick={() => handleSelectMode('CREDITO_FIADO')}
            className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
              paymentMode === 'CREDITO_FIADO'
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25 ring-2 ring-blue-500/30 font-bold'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
            }`}
          >
            <Users className={`w-6 h-6 ${paymentMode === 'CREDITO_FIADO' ? 'text-white' : 'text-amber-500'}`} />
            <span className="text-xs">Crédito (Fiado)</span>
          </button>

          {/* Opción 5: Mixto */}
          <button
            type="button"
            onClick={() => handleSelectMode('MIXTO')}
            className={`col-span-2 sm:col-span-1 p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
              paymentMode === 'MIXTO'
                ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/25 ring-2 ring-blue-500/30 font-bold'
                : 'bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
            }`}
          >
            <Split className={`w-6 h-6 ${paymentMode === 'MIXTO' ? 'text-white' : 'text-purple-500'}`} />
            <span className="text-xs">Mixto</span>
          </button>
        </div>

        {/* CONTENIDO SEGÚN LA OPCIÓN SELECCIONADA */}
        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 min-h-[190px] flex flex-col justify-center">
          
          {/* VISTA 1: EFECTIVO */}
          {paymentMode === 'EFECTIVO' && (
            <div className="space-y-4 max-w-lg mx-auto w-full">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-emerald-500" />
                  Pagó Con:
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={cashInputRef}
                    type="number"
                    step="any"
                    value={cashAmount || ''}
                    onChange={e => setCashAmount(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-48 px-3 py-2 rounded-xl border-2 border-blue-500 dark:border-blue-400 bg-white dark:bg-slate-900 text-xl font-mono font-black text-right text-slate-900 dark:text-white shadow-inner focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={setExactCash}
                    className="px-3 py-2 text-xs font-bold rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 transition"
                  >
                    Exacto
                  </button>
                </div>
              </div>

              {/* Botones de Billetes Rápidos */}
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] font-bold text-slate-400 mr-1">Billetes:</span>
                {CASH_BILLS.map(bill => (
                  <button
                    key={bill}
                    type="button"
                    onClick={() => addCashBill(bill)}
                    className="flex-1 py-1.5 text-xs font-mono font-bold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 text-slate-700 dark:text-slate-300 shadow-xs transition"
                  >
                    +${bill / 1000}k
                  </button>
                ))}
              </div>

              {/* Su Cambio / Vuelto */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-700/80 flex items-center justify-between">
                <span className="text-sm font-extrabold text-slate-600 dark:text-slate-300">
                  Su Cambio (Vuelto):
                </span>
                <span
                  className={`text-2xl font-black font-mono ${
                    change >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                  }`}
                >
                  {formatMoney(change)}
                </span>
              </div>
            </div>
          )}

          {/* VISTA 2: TARJETA */}
          {paymentMode === 'TARJETA' && (
            <div className="space-y-4 max-w-md mx-auto w-full text-center">
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleCardType('DEBITO')}
                  className={`px-5 py-2.5 rounded-xl font-bold text-xs transition ${
                    cardType === 'DEBITO'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Tarjeta de Débito
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleCardType('CREDITO')}
                  className={`px-5 py-2.5 rounded-xl font-bold text-xs transition ${
                    cardType === 'CREDITO'
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Tarjeta de Crédito
                </button>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-400 block mb-1">Monto a cobrar con terminal/posnet:</span>
                <div className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                  {formatMoney(total)}
                </div>
              </div>
            </div>
          )}

          {/* VISTA 3: TRANSFERENCIA */}
          {paymentMode === 'TRANSFERENCIA' && (
            <div className="space-y-3 max-w-md mx-auto w-full text-center">
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                <span className="text-xs text-slate-400 block mb-1">Transferencia / Mercado Pago QR:</span>
                <div className="text-3xl font-black font-mono text-cyan-600 dark:text-cyan-400">
                  {formatMoney(total)}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Verificá en la app bancaria la acreditación antes de confirmar el comprobante.
                </p>
              </div>
            </div>
          )}

          {/* VISTA 4: CRÉDITO / FIADO */}
          {paymentMode === 'CREDITO_FIADO' && (
            <div className="space-y-3 max-w-lg mx-auto w-full">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                Cliente para Cuenta Corriente ("Fiado"):
              </label>

              <select
                value={selectedCustomer?.id || ''}
                onChange={e => {
                  const c = db.customers.find(x => x.id === e.target.value);
                  setSelectedCustomer(c || null);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium"
              >
                <option value="">-- Seleccionar Cliente del Padrón --</option>
                {db.customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} • Saldo actual: {formatMoney(c.balance)} • Límite: {c.unlimited ? 'Sin límite' : formatMoney(c.limit)}
                  </option>
                ))}
              </select>

              {selectedCustomer ? (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-amber-800 dark:text-amber-300 font-bold">Saldo previo adeudado:</span>
                    <span className="font-mono font-bold">{formatMoney(selectedCustomer.balance)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-amber-800 dark:text-amber-300 font-bold">Nuevo cargo a sumar:</span>
                    <span className="font-mono font-bold text-rose-600">+{formatMoney(total)}</span>
                  </div>
                  <div className="flex justify-between border-t border-amber-200 dark:border-amber-800 pt-1 font-bold">
                    <span>Nuevo saldo total resultante:</span>
                    <span className="font-mono">{formatMoney(selectedCustomer.balance + total)}</span>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 p-2.5 rounded-lg border border-amber-200 dark:border-amber-900/30 text-center">
                  ⚠️ Es obligatorio elegir un cliente registrado para autorizar la venta fiada.
                </div>
              )}
            </div>
          )}

          {/* VISTA 5: MIXTO */}
          {paymentMode === 'MIXTO' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                
                {/* Efectivo */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <label className="font-bold text-slate-600 dark:text-slate-300 mb-1 block">💵 Efectivo:</label>
                  <input
                    type="number"
                    step="any"
                    value={cashAmount || ''}
                    onChange={e => setCashAmount(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-right font-bold"
                  />
                </div>

                {/* Débito */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <label className="font-bold text-slate-600 dark:text-slate-300 mb-1 block">💳 Débito:</label>
                  <input
                    type="number"
                    step="any"
                    value={debitAmount || ''}
                    onChange={e => setDebitAmount(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-right font-bold"
                  />
                </div>

                {/* Crédito */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <label className="font-bold text-slate-600 dark:text-slate-300 mb-1 block">💳 Crédito:</label>
                  <input
                    type="number"
                    step="any"
                    value={creditAmount || ''}
                    onChange={e => setCreditAmount(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-right font-bold"
                  />
                </div>

                {/* Transferencia */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <label className="font-bold text-slate-600 dark:text-slate-300 mb-1 block">📱 Transferencia:</label>
                  <input
                    type="number"
                    step="any"
                    value={transfAmount || ''}
                    onChange={e => setTransfAmount(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-right font-bold"
                  />
                </div>

                {/* Fiado */}
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 sm:col-span-2">
                  <label className="font-bold text-slate-600 dark:text-slate-300 mb-1 block">👤 Cuenta Corriente (Fiado):</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="any"
                      value={ccAmount || ''}
                      onChange={e => setCcAmount(parseFloat(e.target.value) || 0)}
                      placeholder="0.00"
                      className="w-32 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-right font-bold"
                    />
                    <select
                      value={selectedCustomer?.id || ''}
                      onChange={e => {
                        const c = db.customers.find(x => x.id === e.target.value);
                        setSelectedCustomer(c || null);
                      }}
                      className="flex-1 px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                    >
                      <option value="">-- Cliente --</option>
                      {db.customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Barra de progreso / Cubierto */}
              <div className="flex justify-between items-center text-xs pt-1 font-bold">
                <span>Total Cubierto: <span className="font-mono">{formatMoney(coveredAmount)}</span></span>
                {pending > 0 ? (
                  <span className="text-rose-500">Faltan cubrir: {formatMoney(pending)}</span>
                ) : (
                  <span className="text-emerald-600">✓ Pago completo cubierto</span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* FACTURACIÓN ELECTRÓNICA ARCA (COMPACTO) */}
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40 text-xs">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={emitArca}
              onChange={e => setEmitArca(e.target.checked)}
              className="rounded text-blue-600"
            />
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              Emitir Factura Electrónica Oficial ARCA (AFIP)
            </span>
          </label>

          {emitArca && (
            <div className="grid grid-cols-2 gap-3 pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-700">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Identificación</label>
                <select
                  value={docType}
                  onChange={e => setDocType(e.target.value)}
                  className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                >
                  <option value="96">DNI</option>
                  <option value="80">CUIT</option>
                  <option value="99">Consumidor Final Sin Identificar</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">Número</label>
                <input
                  type="text"
                  value={docNum}
                  onChange={e => setDocNum(e.target.value)}
                  placeholder="ej: 34567890"
                  className="w-full px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                />
              </div>
            </div>
          )}
        </div>

        {/* BOTONERA DE ACCIÓN ESTILO ELEVENTA (F1 Cobrar e Imprimir, F2 Cobrar, ESC Cancelar) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
          
          {/* F1: Cobrar e Imprimir */}
          <button
            type="button"
            onClick={() => handleConfirmSale(true)}
            className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-md shadow-emerald-600/25 transition flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>F1 - Cobrar e Imprimir</span>
          </button>

          {/* F2: Cobrar sin Imprimir */}
          <button
            type="button"
            onClick={() => handleConfirmSale(false)}
            className="py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs sm:text-sm shadow-md shadow-blue-600/25 transition flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>F2 - Cobrar sin Imprimir</span>
          </button>

          {/* ESC: Cancelar */}
          <button
            type="button"
            onClick={() => closeModal('checkout')}
            className="py-3 px-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs sm:text-sm transition flex items-center justify-center gap-1.5"
          >
            <X className="w-4 h-4" />
            <span>ESC - Cancelar</span>
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};
