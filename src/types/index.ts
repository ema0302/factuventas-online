export type PermissionKey =
  | 'vender'
  | 'descuentos'
  | 'productos_editar'
  | 'aumento_masivo'
  | 'promociones'
  | 'clientes_cc'
  | 'movimientos_caja'
  | 'corte_ciego'
  | 'devoluciones'
  | 'facturar_arca'
  | 'reportes'
  | 'admin_panel';

export type Permissions = Record<PermissionKey, boolean>;

export interface User {
  id: string;
  name: string;
  email?: string;
  role: 'admin' | 'cajero';
  pinHash?: string;
  pin?: string; // Solo temporal previo a migración a hash
  permissions: Permissions;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  dept: string;
  supplier: string;
  cost: number;
  price: number;
  wholesale: number;
  stock: number;
  minStock: number;
  weighable: boolean;
  expiry: string;
  pendingSign: boolean;
  wholesaleMinQty?: number;
}

export interface Promotion {
  id: string;
  name: string;
  units: number;
  discountPct: number;
  mode: 'pairs' | 'combo';
  scope: 'product' | 'category';
  targetId?: string;
  comboItems?: string[];
  active: boolean;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  limit: number;
  balance: number;
  unlimited: boolean;
}

export interface CCMovement {
  id: string;
  date: string;
  customerId: string;
  customerName: string;
  type: 'CARGO' | 'PAGO';
  amount: number;
  paymentMethod?: string;
  detail: string;
}

export interface CashMovement {
  id: string;
  date: string;
  type: 'INGRESO' | 'EGRESO';
  amount: number;
  reason: string;
  user: string;
}

export interface CashBlindClose {
  id: string;
  date: string;
  user: string;
  theoretical: number;
  counted: number;
  diff: number;
  breakdown: Record<string, number>;
  details: string;
}

export interface SaleItem {
  productId: string;
  code: string;
  name: string;
  qty: number;
  price: number;
  originalPrice: number;
  cost: number;
  wholesale: boolean;
  discount: number;
  subtotal: number;
  promoApplied?: string;
}

export interface PaymentBreakdown {
  method: 'EFECTIVO' | 'DEBITO' | 'CREDITO' | 'TRANSFERENCIA' | 'CUENTA_CORRIENTE';
  amount: number;
}

export interface Sale {
  id: string;
  ticketNumber: number;
  date: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethods: PaymentBreakdown[];
  change: number;
  customerId?: string;
  customerName?: string;
  cashierId: string;
  cashierName: string;
  arcaStatus?: 'autorizada' | 'no_autorizada' | 'pendiente';
  arca?: {
    cae: string;
    caeVto: string;
    comprobante: string;
    qrUrl: string;
    tipoComprobante: string;
  };
}

export interface ReturnItem {
  productId: string;
  name: string;
  qty: number;
  refund: number;
}

export interface SaleReturn {
  id: string;
  ticketNumber: number;
  date: string;
  items: ReturnItem[];
  cashier: string;
}

export interface StockMovement {
  id: string;
  date: string;
  productId: string;
  productName: string;
  type: 'VENTA' | 'DEVOLUCION' | 'AJUSTE' | 'ALTA';
  qty: number;
  before: number;
  after: number;
  detail: string;
}

export interface PriceHistoryItem {
  id: string;
  date: string;
  productId: string;
  productName: string;
  oldPrice: number;
  newPrice: number;
  oldWholesale: number;
  newWholesale: number;
  user: string;
}

export interface AuditLogItem {
  id: string;
  date: string;
  user: string;
  action: string;
  detail: string;
}

export interface Branch {
  id: string;
  name: string;
  createdAt: string;
}

export interface CommerceSettings {
  commerceId: string;
  commerceName: string;
  category: string;
  cuit: string;
  ptoVta: number;
  ivaCond: string;
  scaleMode: 'weight' | 'price';
  lastArcaNumber: number;
  printWidth?: '80mm' | '58mm';
}

export interface Database {
  settings: CommerceSettings;
  users: User[];
  products: Product[];
  promos: Promotion[];
  customers: Customer[];
  ccMovements: CCMovement[];
  cashMovements: CashMovement[];
  shifts: any[];
  sales: Sale[];
  returns: SaleReturn[];
  stockMovements: StockMovement[];
  priceHistory: PriceHistoryItem[];
  auditLog: AuditLogItem[];
  branches: Branch[];
}

export interface CartItem {
  product: Product;
  qty: number;
  isWholesale: boolean;
  customPrice?: number;
}

export interface EnrichedCartItem extends CartItem {
  effectivePrice: number;
  subtotal: number;
  discount: number;
  total: number;
  promoName?: string;
}

export interface CartSummary {
  subtotal: number;
  discount: number;
  total: number;
  enriched: EnrichedCartItem[];
  promosCount: number;
}

export type ActiveTab =
  | 'pos'
  | 'productos'
  | 'promociones'
  | 'clientes'
  | 'caja'
  | 'reposicion'
  | 'vencimientos'
  | 'carteleria'
  | 'reportes'
  | 'admin';

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}
