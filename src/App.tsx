import React from 'react';
import { useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { ToastContainer } from './components/common/ToastContainer';
import { AuthScreen } from './components/views/AuthScreen';
import { POSView } from './components/views/POSView';
import { ProductsView } from './components/views/ProductsView';
import { PromotionsView } from './components/views/PromotionsView';
import { CustomersView } from './components/views/CustomersView';
import { CashView } from './components/views/CashView';
import { RestockView } from './components/views/RestockView';
import { ExpiryView } from './components/views/ExpiryView';
import { SignageView } from './components/views/SignageView';
import { ReportsView } from './components/views/ReportsView';
import { AdminView } from './components/views/AdminView';

// Modales
import { CheckoutModal } from './components/modals/CheckoutModal';
import { ReceiptModal } from './components/modals/ReceiptModal';
import { ProductModal } from './components/modals/ProductModal';
import { BulkPriceModal } from './components/modals/BulkPriceModal';
import { PromoModal } from './components/modals/PromoModal';
import { CustomerModal } from './components/modals/CustomerModal';
import { CustomerPaymentModal } from './components/modals/CustomerPaymentModal';
import { ScaleSimulatorModal } from './components/modals/ScaleSimulatorModal';
import { PriceCheckerModal } from './components/modals/PriceCheckerModal';
import { CameraScannerModal } from './components/modals/CameraScannerModal';
import { CashierModal } from './components/modals/CashierModal';
import { CommandPaletteModal } from './components/modals/CommandPaletteModal';
import { QuantityModal } from './components/modals/QuantityModal';

export const App: React.FC = () => {
  const { isAuthenticated, activeTab } = useApp();

  if (!isAuthenticated) {
    return (
      <>
        <AuthScreen />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#070b14] text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      <Header />

      <main className="flex-1 flex flex-col">
        {activeTab === 'pos' && <POSView />}
        {activeTab === 'productos' && <ProductsView />}
        {activeTab === 'promociones' && <PromotionsView />}
        {activeTab === 'clientes' && <CustomersView />}
        {activeTab === 'caja' && <CashView />}
        {activeTab === 'reposicion' && <RestockView />}
        {activeTab === 'vencimientos' && <ExpiryView />}
        {activeTab === 'carteleria' && <SignageView />}
        {activeTab === 'reportes' && <ReportsView />}
        {activeTab === 'admin' && <AdminView />}
      </main>

      {/* Modales Interactivos */}
      <CheckoutModal />
      <ReceiptModal />
      <ProductModal />
      <BulkPriceModal />
      <PromoModal />
      <CustomerModal />
      <CustomerPaymentModal />
      <ScaleSimulatorModal />
      <PriceCheckerModal />
      <CameraScannerModal />
      <CashierModal />
      <CommandPaletteModal />
      <QuantityModal />

      {/* Stack de Notificaciones Toast */}
      <ToastContainer />
    </div>
  );
};
