import React from 'react';
import { useApp } from '../../context/AppContext';
import { BarChart3, TrendingUp, Receipt, DollarSign, Award } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { formatMoney } from '../../services/printer';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

export const ReportsView: React.FC = () => {
  const { db } = useApp();

  const sales = db.sales || [];
  const totalSales = sales.reduce((acc, s) => acc + s.total, 0);
  const totalTickets = sales.length;
  const avgTicket = totalTickets > 0 ? totalSales / totalTickets : 0;

  // Ganancia estimada (precio venta - costo)
  const totalProfit = sales.reduce((acc, s) => {
    const saleCost = (s.items || []).reduce((cAcc, item) => cAcc + (item.cost || 0) * item.qty, 0);
    return acc + (s.total - saleCost);
  }, 0);

  // Desglose por método de pago para el gráfico Doughnut
  const paymentBreakdown: Record<string, number> = {
    EFECTIVO: 0,
    DEBITO: 0,
    CREDITO: 0,
    TRANSFERENCIA: 0,
    CUENTA_CORRIENTE: 0
  };

  sales.forEach(s => {
    (s.paymentMethods || []).forEach(pm => {
      paymentBreakdown[pm.method] = (paymentBreakdown[pm.method] || 0) + pm.amount;
    });
  });

  const doughnutData = {
    labels: ['Efectivo', 'Débito', 'Crédito', 'Transferencia / QR', 'Cuenta Corriente'],
    datasets: [
      {
        data: [
          paymentBreakdown.EFECTIVO,
          paymentBreakdown.DEBITO,
          paymentBreakdown.CREDITO,
          paymentBreakdown.TRANSFERENCIA,
          paymentBreakdown.CUENTA_CORRIENTE
        ],
        backgroundColor: ['#10b981', '#3b82f6', '#8b5cf6', '#06b6d4', '#f59e0b']
      }
    ]
  };

  // Ventas por departamento para el gráfico de barras
  const deptSales: Record<string, number> = {};
  sales.forEach(s => {
    (s.items || []).forEach(item => {
      const prod = db.products.find(p => p.id === item.productId);
      const dept = prod?.dept || 'Varios';
      deptSales[dept] = (deptSales[dept] || 0) + item.subtotal;
    });
  });

  const barData = {
    labels: Object.keys(deptSales),
    datasets: [
      {
        label: 'Ventas ($)',
        data: Object.values(deptSales),
        backgroundColor: '#3b82f6',
        borderRadius: 8
      }
    ]
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 flex-1 flex flex-col">
      <div>
        <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-blue-600" />
          Métricas, Reportes & Desempeño
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Análisis de facturación acumulada, ticket promedio y rendimiento por rubros.
        </p>
      </div>

      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="enterprise-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase font-extrabold">Total Facturado</span>
            <DollarSign className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            {formatMoney(totalSales)}
          </div>
        </div>

        <div className="enterprise-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase font-extrabold">Ganancia Bruta Est.</span>
            <TrendingUp className="w-5 h-5 text-blue-500" />
          </div>
          <div className="text-2xl font-black font-mono text-blue-600 dark:text-blue-400">
            {formatMoney(totalProfit)}
          </div>
        </div>

        <div className="enterprise-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase font-extrabold">Tickets Emitidos</span>
            <Receipt className="w-5 h-5 text-purple-500" />
          </div>
          <div className="text-2xl font-black font-mono text-slate-900 dark:text-white">
            {totalTickets}
          </div>
        </div>

        <div className="enterprise-card p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs uppercase font-extrabold">Ticket Promedio</span>
            <Award className="w-5 h-5 text-amber-500" />
          </div>
          <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">
            {formatMoney(avgTicket)}
          </div>
        </div>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 enterprise-card p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase text-slate-400">
            Ventas Totales por Rubro / Departamento
          </h3>
          <div className="h-64 flex items-center justify-center">
            {Object.keys(deptSales).length > 0 ? (
              <Bar data={barData} options={{ responsive: true, maintainAspectRatio: false }} />
            ) : (
              <span className="text-xs text-slate-400">Aún no se registraron ventas</span>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 enterprise-card p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase text-slate-400">
            Distribución por Método de Cobro
          </h3>
          <div className="h-64 flex items-center justify-center">
            {totalSales > 0 ? (
              <Doughnut data={doughnutData} options={{ responsive: true, maintainAspectRatio: false }} />
            ) : (
              <span className="text-xs text-slate-400">Aún no se registraron cobros</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
