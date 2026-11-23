import type { PermissionKey, Permissions, Database } from '../types';

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  vender: "Realizar Ventas en POS",
  descuentos: "Aplicar Descuentos / Mayorista",
  productos_editar: "Crear / Editar Productos",
  aumento_masivo: "Actualización Masiva Precios",
  promociones: "Gestionar Promociones / Combos",
  clientes_cc: "Cuenta Corriente / Fiado",
  movimientos_caja: "Ingresos / Egresos de Caja",
  corte_ciego: "Realizar Arqueo de Caja Ciego",
  devoluciones: "Registrar Devoluciones",
  facturar_arca: "Emitir Factura Electrónica ARCA",
  reportes: "Ver Reportes y Ganancias",
  admin_panel: "Panel Permisos y Configuración"
};

export const ADMIN_PERMISSIONS: Permissions = {
  vender: true,
  descuentos: true,
  productos_editar: true,
  aumento_masivo: true,
  promociones: true,
  clientes_cc: true,
  movimientos_caja: true,
  corte_ciego: true,
  devoluciones: true,
  facturar_arca: true,
  reportes: true,
  admin_panel: true
};

export const DEFAULT_CASHIER_PERMISSIONS: Permissions = {
  vender: true,
  descuentos: false,
  productos_editar: false,
  aumento_masivo: false,
  promociones: false,
  clientes_cc: true,
  movimientos_caja: true,
  corte_ciego: true,
  devoluciones: false,
  facturar_arca: true,
  reportes: false,
  admin_panel: false
};

export const CASH_BILLS = [1000, 2000, 10000, 20000];

export function buildSeedDatabase(
  commerceId: string,
  commerceName = "Autoservicio del Este",
  category = "Autoservicio / Almacén",
  adminEmail = "admin@autoservicio.com",
  adminPin = "1234",
  loadDemo = true
): Database {
  const today = new Date();
  const addDays = (d: number) => {
    const dt = new Date(today);
    dt.setDate(dt.getDate() + d);
    return dt.toISOString().split("T")[0];
  };

  const users: Database['users'] = [
    {
      id: "u-admin",
      name: "Administrador Principal",
      email: adminEmail,
      role: "admin",
      pin: adminPin,
      permissions: { ...ADMIN_PERMISSIONS }
    },
    {
      id: "u-cajero1",
      name: "Cajero Caja 1",
      email: "caja1@autoservicio.com",
      role: "cajero",
      pin: "0000",
      permissions: { ...DEFAULT_CASHIER_PERMISSIONS }
    }
  ];

  const products: Database['products'] = loadDemo ? [
    { id: "p1", code: "00105", name: "Jamón Cocido Natural x Kg", dept: "Fiambrería", supplier: "Frigorífico Cuyo", cost: 6800, price: 9800, wholesale: 8900, stock: 12.5, minStock: 3, weighable: true, expiry: addDays(5), pendingSign: false },
    { id: "p2", code: "00210", name: "Queso Cremoso Punta del Agua x Kg", dept: "Fiambrería", supplier: "Lácteos del Sur", cost: 5900, price: 8500, wholesale: 7800, stock: 18.0, minStock: 4, weighable: true, expiry: addDays(11), pendingSign: false },
    { id: "p3", code: "7790742123401", name: "Leche Entera La Serenísima 1L", dept: "Lácteos", supplier: "Mastellone Hnos", cost: 1150, price: 1550, wholesale: 1420, stock: 24, minStock: 12, weighable: false, expiry: addDays(3), pendingSign: false },
    { id: "p4", code: "7790742123456", name: "Yogur Bebible Frutilla 1L", dept: "Lácteos", supplier: "Mastellone Hnos", cost: 1400, price: 1950, wholesale: 1790, stock: 8, minStock: 10, weighable: false, expiry: addDays(2), pendingSign: true },
    { id: "p5", code: "7790895000997", name: "Coca-Cola Sabor Original 2.25L", dept: "Bebidas", supplier: "Andina Bebidas", cost: 2300, price: 3200, wholesale: 2950, stock: 36, minStock: 15, weighable: false, expiry: addDays(120), pendingSign: false },
    { id: "p6", code: "7622210812345", name: "Galletitas Oreo Rellenas 118g", dept: "Galletitas", supplier: "Distribuidora Cuyo", cost: 980, price: 1450, wholesale: 1300, stock: 40, minStock: 12, weighable: false, expiry: addDays(90), pendingSign: false },
    { id: "p7", code: "7790070412341", name: "Fideos Tallarines Matarazzo 500g", dept: "Almacén", supplier: "Molinos Río", cost: 950, price: 1380, wholesale: 1250, stock: 6, minStock: 15, weighable: false, expiry: addDays(240), pendingSign: false },
    { id: "p8", code: "7791234500112", name: "Yerba Mate Playadito Suave 1Kg", dept: "Almacén", supplier: "Distribuidora Cuyo", cost: 3200, price: 4450, wholesale: 4100, stock: 4, minStock: 10, weighable: false, expiry: addDays(300), pendingSign: true },
    { id: "p9", code: "7790272001239", name: "Aceite Girasol Cocinero 1.5L", dept: "Almacén", supplier: "Molinos Río", cost: 2450, price: 3350, wholesale: 3100, stock: 14, minStock: 8, weighable: false, expiry: addDays(180), pendingSign: false }
  ] : [];

  const promos: Database['promos'] = loadDemo ? [
    { id: "pr1", name: "2da Unidad al 50% en Galletitas Oreo", units: 2, discountPct: 50, mode: "pairs", scope: "product", targetId: "p6", active: true },
    { id: "pr2", name: "3x2 en Fideos Matarazzo 500g", units: 3, discountPct: 100, mode: "pairs", scope: "product", targetId: "p7", active: true }
  ] : [];

  const customers: Database['customers'] = loadDemo ? [
    { id: "c1", name: "Carlos Mendoza (Vecino)", phone: "5492634551122", email: "carlos@mendoza.com", address: "San Martín 450", notes: "Buen pagador, vecino de confianza", limit: 80000, balance: 14500, unlimited: false },
    { id: "c2", name: "Marta Lucero", phone: "5492634663344", email: "", address: "Belgrano 892", notes: "", limit: 50000, balance: 0, unlimited: false }
  ] : [];

  return {
    settings: {
      commerceId: commerceId.toLowerCase().trim(),
      commerceName: commerceName || "Autoservicio del Este",
      category: category || "Autoservicio / Almacén",
      cuit: "20-34567890-1",
      ptoVta: 4,
      ivaCond: "Monotributo",
      scaleMode: "weight",
      lastArcaNumber: 127,
      printWidth: "80mm"
    },
    users,
    products,
    promos,
    customers,
    ccMovements: loadDemo ? [
      { id: "ccm1", date: new Date().toISOString(), customerId: "c1", customerName: "Carlos Mendoza (Vecino)", type: "CARGO", amount: 14500, detail: "Compra Ticket #1001" }
    ] : [],
    cashMovements: loadDemo ? [
      { id: "cm1", date: new Date().toISOString(), type: "INGRESO", amount: 15000, reason: "Cambio inicial de apertura", user: "Administrador Principal" }
    ] : [],
    shifts: [],
    sales: [],
    returns: [],
    stockMovements: [],
    priceHistory: [],
    auditLog: [],
    branches: [
      { id: "branch-central", name: "Sucursal Central", createdAt: new Date().toISOString() }
    ]
  };
}
