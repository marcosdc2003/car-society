// ============================================================
//  ACCESO AL PANEL DE ADMINISTRACIÓN
// ============================================================
// MODO PUBLICACIÓN (recomendado, en Vercel): el PIN es la variable ADMIN_PIN
//   del servidor y se verifica en la función /api/admin. Nunca llega al navegador.
//
// MODO LOCAL (sin API configurada, ej. `npm run preview`): el chequeo es en el
//   navegador, usando VITE_ADMIN_PIN_HASH / VITE_ADMIN_PIN / DEFAULT_PIN. En este
//   modo el panel solo guarda borradores en tu navegador y exporta JSON, así que
//   no puede cambiar el sitio público.

import { apiLogin } from './adminApi.js';

const DEFAULT_PIN = 'carsociety';
const SESSION_KEY = 'cs_admin_session';
const PIN_KEY = 'cs_admin_pin';

async function sha256(text) {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Abrí el sitio por https:// o desde localhost para usar el PIN con hash.');
  }
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const usingDefaultLocalPin = !import.meta.env.VITE_ADMIN_PIN_HASH && !import.meta.env.VITE_ADMIN_PIN;

/** Devuelve true si el PIN es correcto. remote = la API de publicación está configurada. */
export async function checkPin(pin, remote) {
  let ok;
  if (remote) {
    try {
      await apiLogin(pin);
      ok = true;
    } catch (err) {
      if (err.status === 401) ok = false;
      else throw err;
    }
  } else {
    const hash = (import.meta.env.VITE_ADMIN_PIN_HASH || '').trim().toLowerCase();
    ok = hash ? (await sha256(pin)) === hash : pin === (import.meta.env.VITE_ADMIN_PIN || DEFAULT_PIN);
  }
  if (ok) {
    sessionStorage.setItem(SESSION_KEY, remote ? 'remote' : 'local');
    if (remote) sessionStorage.setItem(PIN_KEY, pin);
  }
  return ok;
}

export const sessionMode = () => sessionStorage.getItem(SESSION_KEY); // 'remote' | 'local' | null
export const sessionPin = () => sessionStorage.getItem(PIN_KEY) || '';
export function logout() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(PIN_KEY);
}
