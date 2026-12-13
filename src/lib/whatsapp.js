import { SITE } from '../config/site.js';
import { formatUYU } from './format.js';

export function whatsappUrl(text) {
  const number = String(SITE.whatsappNumber).replace(/\D/g, '');
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export function productWhatsappUrl(product) {
  const pres = product.presentation ? ` (${product.presentation})` : '';
  return whatsappUrl(
    `Hola ${SITE.brand}! Me interesa consultar por: ${product.name}${pres} - ${formatUYU(product.price)}`,
  );
}

export const generalWhatsappUrl = () =>
  whatsappUrl(`Hola ${SITE.brand}! Quiero hacer una consulta sobre sus productos.`);
