import type { Product } from '../types';

export interface ScaleParseResult {
  matched: boolean;
  product?: Product;
  qty?: number;
  isScaleLabel?: boolean;
}

export function parseScaleBarcode(
  rawCode: string,
  products: Product[],
  scaleMode: 'weight' | 'price' = 'weight',
  isWholesale = false
): ScaleParseResult {
  const code = rawCode.trim();
  // Estándar de balanza: 13 dígitos comenzando con 20, 21 o 22
  if (/^(20|21|22)\d{11}$/.test(code)) {
    const plu = code.substring(2, 7); // 5 dígitos de código producto
    const valueRaw = parseInt(code.substring(7, 12), 10); // 5 dígitos peso (g) o importe (centavos)
    const product = products.find(p => p.code === plu || p.code.padStart(5, "0") === plu);
    
    if (product) {
      let qtyKg = 1;
      if (scaleMode === "weight") {
        qtyKg = +(valueRaw / 1000).toFixed(3);
      } else {
        const amountPesos = valueRaw / 100;
        const unitPrice = isWholesale ? product.wholesale : product.price;
        qtyKg = unitPrice > 0 ? +(amountPesos / unitPrice).toFixed(3) : 1;
      }
      return { matched: true, product, qty: qtyKg, isScaleLabel: true };
    }
  }
  return { matched: false };
}
