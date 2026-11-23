# Factuventas POS Pro (Online & Offline First)

Sistema Integral y Moderno de Punto de Venta (POS) multi-comercio para retail en Argentina, migrado a una arquitectura robusta con **React 19 + TypeScript + Vite + Tailwind CSS**.

---

## 🚀 Características Principales

* **Terminal de Venta Rápida (POS)**: Búsqueda instantánea, atajos de teclado, Command Palette (`Ctrl + K`), tickets en espera (estacionados) y cobro manual libre.
* **Integración con Balanzas Pesables EAN-13**: Decodificador nativo de etiquetas de balanza de fiambrería y carnicería (`20 + PLU + Peso/Importe + Dígito verificador`).
* **Motor de Promociones Dinámico**: Combos automáticos, 2x1, 3x2, descuentos en la 2da unidad y cambio instantáneo a precios mayoristas.
* **Cobro Mixto & Vuelto Rápido**: División de tickets en Efectivo, Débito, Crédito, Transferencia (QR) y Cuenta Corriente ("Fiado"), con sugerencias de billetes comunes ($1.000, $2.000, $10.000, $20.000).
* **Impresión Térmica & WhatsApp**: Comprobantes formateados para impresoras térmicas de 80mm y 58mm, y envío del detalle con un clic a WhatsApp.
* **Cuenta Corriente de Clientes ("Fiado")**: Gestión de padrón de clientes, límites de crédito, registro de compras y recibos de abono.
* **Control de Caja & Arqueo Ciego**: Registro de movimientos de efectivo y arqueo ciego para evitar sesgos al contar el dinero.
* **Gestión de Stock & Aumento Masivo**: Ajuste de precios por rubro o proveedor con reglas de redondeo comercial y encolado automático hacia la **cola de cartelería de góndola**.
* **Alertas de Vencimiento & Liquidación**: Detección de productos próximos a vencer con selector de descuentos de liquidación rápida.
* **Seguridad & Auditoría (v2.1)**: Claves y PINs con hashing local SHA-256 (`crypto.subtle`), bloqueo por inactividad de 30 min, protección contra fuerza bruta y registro de auditoría exportable a CSV.
* **Sincronización Opcional con Supabase**: Base de datos offline-first en el navegador con soporte para sincronización en la nube con Row Level Security (RLS).

---

## 📁 Estructura del Proyecto

```
factuventas-online/
├── index.html                   # Entry point con fuentes y contenedor de impresión
├── src/
│   ├── types/
│   │   └── index.ts             # Definiciones TypeScript de todos los modelos y estados
│   ├── config/
│   │   ├── constants.ts         # Datos semilla, matriz de permisos y denominaciones
│   │   └── supabase.ts          # Inicializador de Supabase y Edge Functions
│   ├── context/
│   │   └── AppContext.tsx       # Estado global reactivo (Auth, DB, Carrito, Modales)
│   ├── services/
│   │   ├── storage.ts           # Persistencia local, exportación de backups y CSV
│   │   ├── security.ts          # Hashing SHA-256, rate limiter y bloqueo de PIN
│   │   ├── scaleParser.ts       # Parser de balanza EAN-13
│   │   ├── promotionsEngine.ts  # Motor de cálculo de promociones y combos
│   │   ├── arca.ts              # Servicio fiscal ARCA (AFIP) y QR string
│   │   └── printer.ts           # Formateo térmico 80mm/58mm y mensaje WhatsApp
│   ├── components/
│   │   ├── common/
│   │   │   ├── Header.tsx       # Barra de navegación, badges, sync y usuario
│   │   │   ├── ToastContainer.tsx # Notificaciones emergentes
│   │   │   └── ModalWrapper.tsx # Contenedor accesible de modales
│   │   ├── views/
│   │   │   ├── AuthScreen.tsx   # Login por PIN, email y registro de comercio
│   │   │   ├── POSView.tsx      # Terminal de caja y carrito
│   │   │   ├── ProductsView.tsx # Catálogo y control de inventario
│   │   │   ├── PromotionsView.tsx # Gestión de combos y promos activas
│   │   │   ├── CustomersView.tsx # Padrón de fiado y cuentas corrientes
│   │   │   ├── CashView.tsx     # Movimientos y arqueo ciego
│   │   │   ├── RestockView.tsx  # Reposición agrupada por proveedor
│   │   │   ├── ExpiryView.tsx   # Vencimientos y liquidación
│   │   │   ├── SignageView.tsx  # Cartelería de góndola con códigos de barra
│   │   │   ├── ReportsView.tsx  # Métricas y gráficos Chart.js
│   │   │   └── AdminView.tsx    # Permisos de cajeros, sucursales y backups
│   │   └── modals/
│   │       ├── CheckoutModal.tsx
│   │       ├── ReceiptModal.tsx
│   │       ├── ProductModal.tsx
│   │       ├── BulkPriceModal.tsx
│   │       ├── PromoModal.tsx
│   │       ├── CustomerModal.tsx
│   │       ├── CustomerPaymentModal.tsx
│   │       ├── ScaleSimulatorModal.tsx
│   │       ├── PriceCheckerModal.tsx
│   │       ├── CameraScannerModal.tsx
│   │       ├── CashierModal.tsx
│   │       └── CommandPaletteModal.tsx
│   ├── App.tsx                  # Enrutador de vistas y modales
│   ├── main.tsx                 # Montaje en el DOM con AppProvider
│   └── index.css                # Tailwind directives, print styles y scrollbars
├── tailwind.config.js
├── postcss.config.js
└── package.json
```

---

## 🛠️ Comandos de Desarrollo

```bash
# Instalar dependencias
npm install

# Iniciar servidor de desarrollo local
npm run dev

# Compilar para producción (typecheck + bundle optimizado)
npm run build

# Previsualizar la compilación de producción
npm run preview
```

---

## 🔐 Credenciales Demo por Defecto

* **ID de Comercio**: `autoservicio-este`
* **Administrador**: PIN `1234` (acceso a todos los módulos y configuración)
* **Cajero**: PIN `0000` (acceso restringido a caja POS y fiado)
