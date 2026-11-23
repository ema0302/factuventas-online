import type { User } from '../types';

export async function hashLocalPassword(plainText: string): Promise<string> {
  if (!plainText) return "";
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(plainText);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");
  } catch (err) {
    console.warn("crypto.subtle no disponible, fallback seguro:", err);
    let hash = 0;
    for (let i = 0; i < plainText.length; i++) {
      hash = (hash << 5) - hash + plainText.charCodeAt(i);
      hash |= 0;
    }
    return `fb_${Math.abs(hash)}`;
  }
}

const pinAttempts = new Map<string, { attempts: number; until: number }>();

export async function verifyUserPin(
  user: User,
  pin: string,
  commerceId: string,
  onAutoMigrateHash?: (newHash: string) => void
): Promise<{ success: boolean; error?: string }> {
  const key = `fv21_pin_lock_${commerceId}_${user.id}`;
  const now = Date.now();

  let rec: { attempts: number; until: number } | null | undefined = pinAttempts.get(key);
  if (!rec) {
    try {
      const stored = localStorage.getItem(key);
      if (stored) rec = JSON.parse(stored);
    } catch (_) {
      rec = undefined;
    }
  }

  if (rec && rec.until > now) {
    const secs = Math.ceil((rec.until - now) / 1000);
    return {
      success: false,
      error: `Demasiados intentos. Volvé a probar en ${secs} segundos.`
    };
  }

  let valid = false;
  if (user.pinHash) {
    const inputHash = await hashLocalPassword(pin);
    valid = user.pinHash === inputHash;
  } else if (user.pin) {
    // Migración transparente de PIN plano a PIN hash
    valid = String(user.pin) === String(pin);
    if (valid) {
      const newHash = await hashLocalPassword(pin);
      if (onAutoMigrateHash) onAutoMigrateHash(newHash);
    }
  }

  if (valid) {
    pinAttempts.delete(key);
    localStorage.removeItem(key);
    return { success: true };
  }

  const attempts = (rec?.attempts || 0) + 1;
  const next = { attempts, until: attempts >= 5 ? now + 60_000 : 0 };
  pinAttempts.set(key, next);
  localStorage.setItem(key, JSON.stringify(next));

  if (attempts >= 5) {
    return {
      success: false,
      error: "Cinco intentos incorrectos. Acceso bloqueado durante 60 segundos."
    };
  }

  return { success: false, error: "PIN incorrecto" };
}
