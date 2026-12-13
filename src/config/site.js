// ============================================================
//  CONFIGURACIÓN GENERAL DEL SITIO — editá acá tus datos
// ============================================================
// El número de WhatsApp se toma de la variable de entorno VITE_WHATSAPP_NUMBER
// (configurala en Vercel). Si no existe, se usa el valor de respaldo de abajo.
// Formato: solo dígitos, código de país incluido, sin "+" ni "0" inicial.
// Uruguay: 598 + celular sin el 0  →  099 123 456  =  59899123456

export const SITE = {
  brand: 'CAR SOCIETY',
  tagline: 'More Than Car Care',
  location: 'Uruguay',
  currency: 'UYU',
  whatsappNumber: import.meta.env.VITE_WHATSAPP_NUMBER || '59899123456', // ← CAMBIAR
  instagramUrl: import.meta.env.VITE_INSTAGRAM_URL || '',
  logo: '/logo.webp',
};

export const WHATSAPP_IS_PLACEHOLDER = SITE.whatsappNumber === '59899123456';
