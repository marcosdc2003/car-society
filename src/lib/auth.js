// ============================================================
//  PIN DEL PANEL DE ADMINISTRACIÓN
// ============================================================
// Orden de prioridad:
//   1. VITE_ADMIN_PIN_HASH  (SHA-256 del PIN, recomendado: npm run hash-pin -- TU_PIN)
//   2. VITE_ADMIN_PIN       (PIN en texto plano)
//   3. DEFAULT_PIN          (solo para desarrollo — cambialo o definí las variables)
//
// IMPORTANTE: esta app es 100% estática, así que el chequeo ocurre en el navegador.
// Es una "puerta" para que un cliente no entre por accidente, NO una seguridad fuerte.
// Igualmente el riesgo es bajo: el panel solo modifica el localStorage de quien lo usa;
// nadie puede cambiar el catálogo público sin acceso a tu repo de GitHub.
// Si en el futuro conectás una base de datos (Supabase), usá su Auth + RLS.

const DEFAULT_PIN = 'carsociety';
const SESSION_KEY = 'cs_admin_session';

async function sha256(text) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Abrí el sitio por https:// o desde localhost para usar el PIN con hash.');
  }
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const usingDefaultPin = !import.meta.env.VITE_ADMIN_PIN_HASH && !import.meta.env.VITE_ADMIN_PIN;

export async function checkPin(pin) {
  const hash = (import.meta.env.VITE_ADMIN_PIN_HASH || '').trim().toLowerCase();
  const ok = hash ? (await sha256(pin)) === hash : pin === (import.meta.env.VITE_ADMIN_PIN || DEFAULT_PIN);
  if (ok) sessionStorage.setItem(SESSION_KEY, '1');
  return ok;
}

export const isLoggedIn = () => sessionStorage.getItem(SESSION_KEY) === '1';
export const logout = () => sessionStorage.removeItem(SESSION_KEY);
