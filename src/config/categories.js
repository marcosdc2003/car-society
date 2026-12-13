// El "id" es lo que se guarda en cada producto. Podés cambiar el texto (label) libremente.
export const CATEGORIES = [
  { id: 'proteccion', label: 'Protección y Tratamientos', short: 'Protección' },
  { id: 'ceras', label: 'Ceras y Selladores', short: 'Ceras' },
  { id: 'neumaticos', label: 'Acondicionador de Neumáticos', short: 'Neumáticos' },
  { id: 'limpieza', label: 'Limpieza y Descontaminado', short: 'Limpieza' },
  { id: 'cuero', label: 'Limpieza de Cuero', short: 'Cuero' },
  { id: 'accesorios', label: 'Microfibras y Accesorios', short: 'Accesorios' },
];

export const categoryLabel = (id) => CATEGORIES.find((c) => c.id === id)?.label ?? id;
