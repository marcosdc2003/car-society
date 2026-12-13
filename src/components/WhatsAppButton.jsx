import { WhatsAppIcon } from './icons.jsx';

/** Botón/enlace naranja de WhatsApp. size: 'sm' | 'md' | 'lg' */
export default function WhatsAppButton({ href, children, size = 'md', className = '', onClick }) {
  const sizes = {
    sm: 'px-3 py-2 text-sm gap-1.5',
    md: 'px-4 py-2.5 text-sm gap-2',
    lg: 'px-6 py-3.5 text-base gap-2.5',
  };
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={`inline-flex items-center justify-center rounded-xl bg-brand-500 font-semibold text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-600 hover:shadow-brand-500/40 active:scale-[0.98] ${sizes[size]} ${className}`}
    >
      <WhatsAppIcon className={size === 'lg' ? 'size-5' : 'size-4'} />
      {children}
    </a>
  );
}
