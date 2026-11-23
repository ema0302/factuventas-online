import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import type {
  Database,
  User,
  Product,
  Customer,
  CartItem,
  CartSummary,
  Sale,
  ActiveTab,
  Toast,
  PermissionKey
} from '../types';
import { loadCommerceDB, saveCommerceDB, syncToSupabase } from '../services/storage';
import { verifyUserPin } from '../services/security';
import { evaluateCartPromotions } from '../services/promotionsEngine';

interface ModalState {
  isOpen: boolean;
  data?: any;
}

interface AppContextType {
  commerceId: string;
  setCommerceId: (id: string) => void;
  currentUser: User | null;
  isAuthenticated: boolean;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;

  // Autenticación
  loginWithPin: (cid: string, userId: string, pin: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  hasPerm: (key: PermissionKey) => boolean;

  // Base de Datos & Auditoría
  db: Database;
  updateDB: (updater: (prev: Database) => Database) => void;
  addAuditLog: (action: string, detail: string) => void;
  syncStatus: 'synced' | 'pending' | 'local';

  // Carrito & POS
  cart: CartItem[];
  addToCart: (product: Product, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeCartItem: (productId: string) => void;
  clearCart: () => void;
  wholesaleMode: boolean;
  setWholesaleMode: (mode: boolean) => void;
  toggleItemWholesale: (productId: string) => void;
  manualDiscountPct: number;
  setManualDiscountPct: (pct: number) => void;
  selectedCustomer: Customer | null;
  setSelectedCustomer: (cust: Customer | null) => void;
  cartSummary: CartSummary;

  // Tickets en espera (estacionados)
  parkedTickets: { id: string; date: string; cart: CartItem[]; customer?: Customer | null }[];
  parkCurrentTicket: () => void;
  resumeParkedTicket: (id: string) => void;
  deleteParkedTicket: (id: string) => void;

  // Ventas & Comprobantes
  lastSale: Sale | null;
  setLastSale: (sale: Sale | null) => void;

  // Modales & Toasts
  modals: Record<string, ModalState>;
  openModal: (name: string, data?: any) => void;
  closeModal: (name: string) => void;
  toasts: Toast[];
  showToast: (message: string, type?: Toast['type']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [commerceId, setCommerceId] = useState<string>(() => {
    return localStorage.getItem('last_commerce_id') || 'autoservicio-este';
  });

  const [db, setDb] = useState<Database>(() => loadCommerceDB(commerceId));
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<'synced' | 'pending' | 'local'>('synced');
  const [activeTab, setActiveTab] = useState<ActiveTab>('pos');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('factuventas_dark_mode') === 'true';
  });

  // Carrito y checkout
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wholesaleMode, setWholesaleMode] = useState<boolean>(false);
  const [manualDiscountPct, setManualDiscountPct] = useState<number>(0);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [parkedTickets, setParkedTickets] = useState<{ id: string; date: string; cart: CartItem[]; customer?: Customer | null }[]>([]);
  const [lastSale, setLastSale] = useState<Sale | null>(null);

  // Modales y Notificaciones
  const [modals, setModals] = useState<Record<string, ModalState>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Guardado y sincronización reactiva
  const updateDB = useCallback((updater: (prev: Database) => Database) => {
    setDb(prev => {
      const next = updater(prev);
      saveCommerceDB(commerceId, next);
      syncToSupabase(commerceId, next).then(res => {
        setSyncStatus(res.status);
      });
      return next;
    });
  }, [commerceId]);

  const addAuditLog = useCallback((action: string, detail: string) => {
    const entry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      user: currentUser?.name || 'Sistema',
      action,
      detail
    };
    updateDB(prev => ({
      ...prev,
      auditLog: [entry, ...(prev.auditLog || [])].slice(0, 3000)
    }));
  }, [currentUser, updateDB]);

  // Notificaciones Toast
  const showToast = useCallback((message: string, type: Toast['type'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Control de Modales
  const openModal = useCallback((name: string, data?: any) => {
    setModals(prev => ({ ...prev, [name]: { isOpen: true, data } }));
  }, []);

  const closeModal = useCallback((name: string) => {
    setModals(prev => ({ ...prev, [name]: { isOpen: false, data: undefined } }));
  }, []);

  // Permisos
  const hasPerm = useCallback((key: PermissionKey): boolean => {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    return Boolean(currentUser.permissions?.[key]);
  }, [currentUser]);

  // Modo Oscuro
  const toggleDarkMode = useCallback(() => {
    setIsDarkMode(prev => {
      const next = !prev;
      localStorage.setItem('factuventas_dark_mode', String(next));
      if (next) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Manejo de inactividad (30 min auto-logout)
  useEffect(() => {
    if (!currentUser) return;
    let timer: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        showToast("Sesión cerrada por 30 minutos de inactividad.", "warning");
        logout();
      }, 30 * 60 * 1000);
    };

    const events = ['click', 'keydown', 'touchstart'];
    events.forEach(e => window.addEventListener(e, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [currentUser, showToast]);

  // Autenticación con PIN
  const loginWithPin = useCallback(async (cid: string, userId: string, pin: string) => {
    const cleanCid = cid.trim().toLowerCase();
    const loadedDb = cleanCid === commerceId ? db : loadCommerceDB(cleanCid);
    const user = loadedDb.users.find(u => u.id === userId);

    if (!user) {
      return { success: false, error: 'Usuario no encontrado' };
    }

    const verification = await verifyUserPin(user, pin, cleanCid, (newHash) => {
      user.pinHash = newHash;
      delete user.pin;
      saveCommerceDB(cleanCid, loadedDb);
    });

    if (!verification.success) {
      return verification;
    }

    if (cleanCid !== commerceId) {
      setCommerceId(cleanCid);
      setDb(loadedDb);
      localStorage.setItem('last_commerce_id', cleanCid);
    }

    setCurrentUser(user);
    showToast(`Bienvenido, ${user.name}`, 'success');
    return { success: true };
  }, [commerceId, db, showToast]);

  const logout = useCallback(() => {
    if (currentUser) {
      addAuditLog("Cierre de sesión", currentUser.name);
    }
    setCurrentUser(null);
    setCart([]);
    setSelectedCustomer(null);
  }, [currentUser, addAuditLog]);

  // Operaciones del Carrito
  const addToCart = useCallback((product: Product, qty = 1) => {
    setCart(prev => {
      const existing = prev.find(i => i.product.id === product.id);
      if (existing) {
        return prev.map(i =>
          i.product.id === product.id ? { ...i, qty: +(i.qty + qty).toFixed(3) } : i
        );
      }
      return [{ product, qty: +qty.toFixed(3), isWholesale: false }, ...prev];
    });
  }, []);

  const updateCartQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setCart(prev => prev.filter(i => i.product.id !== productId));
      return;
    }
    setCart(prev => prev.map(i => (i.product.id === productId ? { ...i, qty: +qty.toFixed(3) } : i)));
  }, []);

  const removeCartItem = useCallback((productId: string) => {
    setCart(prev => prev.filter(i => i.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setSelectedCustomer(null);
    setManualDiscountPct(0);
  }, []);

  const toggleItemWholesale = useCallback((productId: string) => {
    setCart(prev =>
      prev.map(i => (i.product.id === productId ? { ...i, isWholesale: !i.isWholesale } : i))
    );
  }, []);

  // Resumen del carrito calculado
  const cartSummary = useMemo(() => {
    return evaluateCartPromotions(cart, db.promos || [], db.products || [], wholesaleMode, manualDiscountPct);
  }, [cart, db.promos, db.products, wholesaleMode, manualDiscountPct]);

  // Tickets en espera
  const parkCurrentTicket = useCallback(() => {
    if (cart.length === 0) {
      showToast("El carrito está vacío para estacionar.", "warning");
      return;
    }
    const parked = {
      id: `parked-${Date.now()}`,
      date: new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }),
      cart: [...cart],
      customer: selectedCustomer
    };
    setParkedTickets(prev => [parked, ...prev]);
    clearCart();
    showToast("Ticket puesto en espera correctamente.", "success");
  }, [cart, selectedCustomer, clearCart, showToast]);

  const resumeParkedTicket = useCallback((id: string) => {
    const ticket = parkedTickets.find(t => t.id === id);
    if (!ticket) return;
    setCart(ticket.cart);
    setSelectedCustomer(ticket.customer || null);
    setParkedTickets(prev => prev.filter(t => t.id !== id));
    showToast("Ticket recuperado al punto de venta.", "info");
  }, [parkedTickets, showToast]);

  const deleteParkedTicket = useCallback((id: string) => {
    setParkedTickets(prev => prev.filter(t => t.id !== id));
    showToast("Ticket en espera eliminado.", "info");
  }, [showToast]);

  return (
    <AppContext.Provider
      value={{
        commerceId,
        setCommerceId,
        currentUser,
        isAuthenticated: Boolean(currentUser),
        isDarkMode,
        toggleDarkMode,
        activeTab,
        setActiveTab,
        loginWithPin,
        logout,
        hasPerm,
        db,
        updateDB,
        addAuditLog,
        syncStatus,
        cart,
        addToCart,
        updateCartQty,
        removeCartItem,
        clearCart,
        wholesaleMode,
        setWholesaleMode,
        toggleItemWholesale,
        manualDiscountPct,
        setManualDiscountPct,
        selectedCustomer,
        setSelectedCustomer,
        cartSummary,
        parkedTickets,
        parkCurrentTicket,
        resumeParkedTicket,
        deleteParkedTicket,
        lastSale,
        setLastSale,
        modals,
        openModal,
        closeModal,
        toasts,
        showToast,
        dismissToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp debe ser utilizado dentro de un AppProvider');
  }
  return context;
};
