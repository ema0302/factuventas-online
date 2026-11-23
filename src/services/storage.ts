import type { Database, AuditLogItem } from '../types';
import { buildSeedDatabase } from '../config/constants';
import { supabaseClient } from '../config/supabase';

export function getStorageKey(commerceId: string): string {
  return `factuventas_cloud_pos_v2_${commerceId.toLowerCase().trim()}`;
}

export function loadCommerceDB(commerceId: string): Database {
  const key = getStorageKey(commerceId);
  const raw = localStorage.getItem(key);
  if (raw) {
    try {
      const loaded: Database = JSON.parse(raw);
      loaded.products = (loaded.products || []).map(p => ({ wholesaleMinQty: 0, ...p }));
      loaded.returns = loaded.returns || [];
      loaded.shifts = loaded.shifts || [];
      loaded.stockMovements = loaded.stockMovements || [];
      loaded.priceHistory = loaded.priceHistory || [];
      loaded.auditLog = loaded.auditLog || [];
      loaded.branches = loaded.branches || [{ id: "branch-central", name: "Sucursal Central", createdAt: new Date().toISOString() }];
      return loaded;
    } catch (e) {
      console.error("Error al parsear base de datos local:", e);
    }
  }

  const seeded = buildSeedDatabase(commerceId, "Autoservicio del Este", "Autoservicio / Almacén", "admin@autoservicio.com", "1234", true);
  localStorage.setItem(key, JSON.stringify(seeded));
  return seeded;
}

export function saveCommerceDB(commerceId: string, db: Database): void {
  const key = getStorageKey(commerceId);
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch (err) {
    console.error("Error guardando base de datos en localStorage:", err);
  }
}

export async function syncToSupabase(commerceId: string, db: Database): Promise<{ status: 'synced' | 'pending'; error?: any }> {
  const queueKey = `fv21_sync_queue_${commerceId}`;
  const job = { commerce_id: commerceId, payload: db, updated_at: new Date().toISOString() };

  try {
    localStorage.setItem(queueKey, JSON.stringify(job));
  } catch (err) {
    console.warn("No se pudo guardar la cola de sincronización local:", err);
  }

  if (!supabaseClient || !navigator.onLine) {
    return { status: 'pending' };
  }

  try {
    const { error } = await supabaseClient.from("comercios_estado").upsert(job, { onConflict: "commerce_id" });
    if (error) throw error;
    localStorage.removeItem(queueKey);
    return { status: 'synced' };
  } catch (err) {
    console.warn("FactuVentas: sincronización en la nube pendiente:", err);
    return { status: 'pending', error: err };
  }
}

export function exportBackup(commerceId: string, db: Database): void {
  const payload = {
    app: "FactuVentas",
    version: "2.1",
    exportedAt: new Date().toISOString(),
    commerceId,
    database: db
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `FactuVentas_Backup_${commerceId}_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importBackup(file: File, currentCommerceId: string): Promise<Database> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const db: Database = parsed.database || parsed;
  const sourceCommerce = String(db?.settings?.commerceId || parsed.commerceId || "").toLowerCase();

  if (
    !db ||
    !db.settings ||
    !Array.isArray(db.products) ||
    !Array.isArray(db.sales) ||
    sourceCommerce !== String(currentCommerceId).toLowerCase()
  ) {
    throw new Error("La copia de seguridad no es válida o pertenece a otro comercio.");
  }

  return db;
}

export function exportAuditCSV(auditLog: AuditLogItem[], commerceId: string): void {
  const rows = [
    ["Fecha", "Usuario", "Acción", "Detalle"],
    ...auditLog.map(a => [a.date, a.user, a.action, a.detail])
  ];
  const csv = rows.map(r => r.map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `FactuVentas_Auditoria_${commerceId}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
