import type { Sale, CommerceSettings } from '../types';
import { supabaseClient, SUPABASE_CONFIG } from '../config/supabase';

export interface ArcaEmissionResult {
  authorized: boolean;
  cae?: string;
  caeVto?: string;
  comprobante?: string;
  qrUrl?: string;
  tipoComprobante?: string;
  error?: string;
}

export function generateArcaQrUrl(
  cuit: string,
  ptoVta: number,
  tipoCmp: number,
  nroCmp: number,
  importe: number,
  cae: string,
  fecha: string,
  docTipo = 99,
  docNro = 0
): string {
  const cleanCuit = parseInt(cuit.replace(/\D/g, ""), 10) || 0;
  const payload = {
    ver: 1,
    fecha: fecha.slice(0, 10),
    cuit: cleanCuit,
    ptoVta,
    tipoCmp,
    nroCmp,
    importe: +importe.toFixed(2),
    moneda: "PES",
    ctz: 1,
    tipoDocRec: docTipo,
    nroDocRec: docNro,
    tipoCodAut: "E",
    codAut: parseInt(cae, 10) || 0
  };

  const jsonStr = JSON.stringify(payload);
  const base64 = btoa(unescape(encodeURIComponent(jsonStr)));
  return `https://www.afip.gob.ar/fe/qr/?p=${base64}`;
}

export async function emitArcaInvoice(
  saleRecord: Sale,
  docType: string,
  docNum: string,
  settings: CommerceSettings
): Promise<ArcaEmissionResult> {
  if (!supabaseClient || !SUPABASE_CONFIG.arcaEdgeFunctionName) {
    return {
      authorized: false,
      error: "ARCA no está configurado en Supabase Edge Functions. Se emite como Ticket No Fiscal."
    };
  }

  try {
    const { data, error } = await supabaseClient.functions.invoke(SUPABASE_CONFIG.arcaEdgeFunctionName, {
      body: {
        commerceId: settings.commerceId,
        cuit: settings.cuit,
        ptoVta: settings.ptoVta,
        total: saleRecord.total,
        docType,
        docNum,
        items: saleRecord.items,
        customerName: saleRecord.customerName
      }
    });

    if (error) throw error;
    if (!data || !data.cae || !data.comprobante || !data.caeVto || !data.qrUrl) {
      throw new Error("La función ARCA no devolvió CAE, comprobante, vencimiento y QR completos.");
    }

    return {
      authorized: true,
      cae: data.cae,
      caeVto: data.caeVto,
      comprobante: data.comprobante,
      qrUrl: data.qrUrl,
      tipoComprobante: data.tipoComprobante || "Factura B"
    };
  } catch (err: any) {
    console.error("Error al emitir factura ARCA:", err);
    return {
      authorized: false,
      error: err.message || "Error al conectar con el servicio de ARCA."
    };
  }
}
