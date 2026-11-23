import type { CartItem, Product, Promotion, EnrichedCartItem, CartSummary } from '../types';

export function evaluateCartPromotions(
  cartItems: CartItem[],
  promos: Promotion[],
  products: Product[],
  globalWholesale: boolean,
  manualDiscountPct = 0
): CartSummary {
  const activePromos = promos.filter(p => p.active);

  const enriched: EnrichedCartItem[] = cartItems.map(item => {
    const prod = products.find(p => p.id === item.product.id) || item.product;
    const autoWholesale = !item.product.weighable && (prod.wholesaleMinQty || 0) > 0 && item.qty >= (prod.wholesaleMinQty || 0);
    const isWholesale = item.isWholesale || globalWholesale || autoWholesale;
    
    // Si tiene customPrice (artículo manual o precio libre)
    const unitPrice = item.customPrice !== undefined ? item.customPrice : (isWholesale ? prod.wholesale : prod.price);
    const subtotal = +(unitPrice * item.qty).toFixed(2);

    let promoDiscount = 0;
    let promoName: string | undefined = undefined;

    // Buscar promoción aplicable
    const promo = activePromos.find(pr =>
      (pr.scope === "product" && pr.targetId === prod.id) ||
      (pr.scope === "category" && pr.targetId === prod.dept)
    );

    if (promo && item.qty >= (promo.units || 2)) {
      const minUnits = promo.units || 2;
      const pct = promo.discountPct || 50;
      const mode = promo.mode || 'pairs';

      if (mode === 'pairs') {
        const sets = Math.floor(item.qty / minUnits);
        promoDiscount = +(sets * (unitPrice * (pct / 100))).toFixed(2);
        if (pct === 100) {
          promoName = `${minUnits}x${minUnits - sets} (-${sets} u.)`;
        } else {
          promoName = `${minUnits} u. (${pct}% desc.)`;
        }
      } else if (mode === 'combo') {
        promoDiscount = +(subtotal * (pct / 100)).toFixed(2);
        promoName = `Pack ${minUnits}+ (${pct}% OFF)`;
      }
    }

    const total = Math.max(0, +(subtotal - promoDiscount).toFixed(2));

    return {
      ...item,
      effectivePrice: unitPrice,
      subtotal,
      discount: promoDiscount,
      total,
      promoName
    };
  });

  const grossTotal = enriched.reduce((acc, item) => acc + item.subtotal, 0);
  const promoSavings = enriched.reduce((acc, item) => acc + item.discount, 0);
  const afterPromos = Math.max(0, grossTotal - promoSavings);

  const manualDiscountAmount = +(afterPromos * (manualDiscountPct / 100)).toFixed(2);
  const totalDiscount = +(promoSavings + manualDiscountAmount).toFixed(2);
  const finalTotal = Math.max(0, +(afterPromos - manualDiscountAmount).toFixed(2));
  const promosCount = enriched.filter(item => (item.discount || 0) > 0).length;

  return {
    subtotal: grossTotal,
    discount: totalDiscount,
    total: finalTotal,
    enriched,
    promosCount
  };
}
