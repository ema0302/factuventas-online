import type { Sale, CommerceSettings } from '../types';

export function formatMoney(val: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2
  }).format(val || 0);
}

export function generateWhatsAppMessage(sale: Sale, settings: CommerceSettings): string {
  const lines: string[] = [
    `🧾 *COMPROBANTE DE COMPRA*`,
    `🏪 *${settings.commerceName}*`,
    `Ticket #${sale.ticketNumber} · ${new Date(sale.date).toLocaleString('es-AR')}`,
    `Cajero: ${sale.cashierName}`,
    `--------------------------------`
  ];

  sale.items.forEach(item => {
    let desc = `• ${item.qty}x ${item.name} = ${formatMoney(item.subtotal)}`;
    if (item.discount > 0) {
      desc += ` _(Desc: -${formatMoney(item.discount)})_`;
    }
    lines.push(desc);
  });

  lines.push(`--------------------------------`);
  if (sale.discount > 0) {
    lines.push(`Subtotal: ${formatMoney(sale.subtotal)}`);
    lines.push(`Descuentos: -${formatMoney(sale.discount)}`);
  }
  lines.push(`*TOTAL ABONADO: ${formatMoney(sale.total)}*`);
  
  const methods = sale.paymentMethods.map(pm => `${pm.method}: ${formatMoney(pm.amount)}`).join(', ');
  lines.push(`Forma de pago: ${methods}`);

  if (sale.change > 0) {
    lines.push(`Vuelto: ${formatMoney(sale.change)}`);
  }

  if (sale.arca?.cae) {
    lines.push(`--------------------------------`);
    lines.push(`*${sale.arca.tipoComprobante}*`);
    lines.push(`CAE: ${sale.arca.cae} (Vto: ${sale.arca.caeVto})`);
  } else {
    lines.push(`_Comprobante no fiscal_`);
  }

  lines.push(`--------------------------------`);
  lines.push(`¡Muchas gracias por su compra!`);

  return encodeURIComponent(lines.join('\n'));
}

export function printThermalReceipt(sale: Sale, settings: CommerceSettings): void {
  const printArea = document.getElementById('print-area');
  if (!printArea) return;

  const is80 = (settings.printWidth || '80mm') === '80mm';
  const widthClass = is80 ? 'w-[76mm]' : 'w-[54mm]';

  const itemsHtml = sale.items
    .map(
      item => `
    <div style="display:flex; justify-content:space-between; margin-bottom: 2px; font-size: 11px;">
      <span style="flex: 1; text-align: left; padding-right: 4px;">${item.qty}x ${item.name}</span>
      <span style="font-weight: 600;">${formatMoney(item.subtotal)}</span>
    </div>
    ${item.discount > 0 ? `<div style="font-size: 9px; color: #555; text-align: right;">(Desc: -${formatMoney(item.discount)})</div>` : ''}
  `
    )
    .join('');

  const paymentsHtml = sale.paymentMethods
    .map(
      pm => `
    <div style="display:flex; justify-content:space-between; font-size: 11px;">
      <span>${pm.method}:</span>
      <span>${formatMoney(pm.amount)}</span>
    </div>
  `
    )
    .join('');

  printArea.innerHTML = `
    <div class="${widthClass} font-mono p-2 text-black" style="font-family: monospace; font-size: 11px; margin: 0 auto;">
      <div style="text-align: center; margin-bottom: 8px;">
        <h2 style="font-size: 14px; font-weight: bold; margin: 0;">${settings.commerceName}</h2>
        <p style="margin: 2px 0; font-size: 10px;">${settings.category}</p>
        <p style="margin: 2px 0; font-size: 10px;">CUIT: ${settings.cuit} · PV: ${String(settings.ptoVta).padStart(4, '0')}</p>
      </div>

      <div style="border-top: 1px dashed black; border-bottom: 1px dashed black; padding: 4px 0; margin-bottom: 6px; font-size: 10px;">
        <div>Ticket #${sale.ticketNumber}</div>
        <div>Fecha: ${new Date(sale.date).toLocaleString('es-AR')}</div>
        <div>Cajero: ${sale.cashierName}</div>
        ${sale.customerName ? `<div>Cliente: ${sale.customerName}</div>` : ''}
      </div>

      <div style="margin-bottom: 6px;">
        ${itemsHtml}
      </div>

      <div style="border-top: 1px dashed black; padding-top: 4px; margin-bottom: 6px;">
        ${
          sale.discount > 0
            ? `
          <div style="display:flex; justify-content:space-between; font-size: 11px;">
            <span>Subtotal:</span>
            <span>${formatMoney(sale.subtotal)}</span>
          </div>
          <div style="display:flex; justify-content:space-between; font-size: 11px;">
            <span>Descuentos:</span>
            <span>-${formatMoney(sale.discount)}</span>
          </div>
        `
            : ''
        }
        <div style="display:flex; justify-content:space-between; font-size: 13px; font-weight: bold; margin: 4px 0;">
          <span>TOTAL:</span>
          <span>${formatMoney(sale.total)}</span>
        </div>
      </div>

      <div style="border-top: 1px dashed black; padding: 4px 0; margin-bottom: 6px;">
        ${paymentsHtml}
        ${sale.change > 0 ? `<div style="display:flex; justify-content:space-between; font-size: 11px; font-weight: bold;"><span>Vuelto:</span><span>${formatMoney(sale.change)}</span></div>` : ''}
      </div>

      <div style="text-align: center; font-size: 10px; margin-top: 8px;">
        ${
          sale.arca?.cae
            ? `
          <p style="font-weight: bold; margin: 2px 0;">${sale.arca.tipoComprobante}</p>
          <p style="margin: 2px 0;">CAE: ${sale.arca.cae}</p>
          <p style="margin: 2px 0;">Vto CAE: ${sale.arca.caeVto}</p>
        `
            : `<p style="margin: 2px 0;">*** DOCUMENTO NO FISCAL ***</p>`
        }
        <p style="margin-top: 6px;">¡Gracias por su visita!</p>
      </div>
    </div>
  `;

  window.print();
}
