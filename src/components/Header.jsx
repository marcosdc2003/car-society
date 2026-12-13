import { SITE } from '../config/site.js';
import { generalWhatsappUrl } from '../lib/whatsapp.js';
import WhatsAppButton from './WhatsAppButton.jsx';

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-700/70 bg-ink-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <a href="/" className="flex items-center gap-3" aria-label={`${SITE.brand} — inicio`}>
          <img src={SITE.logo} alt="" className="size-10 rounded-full ring-1 ring-brand-500/40" width="40" height="40" />
          <div className="leading-none">
            <p className="font-display text-xl font-extrabold uppercase italic tracking-wide">
              <span className="text-chrome-gradient">CAR</span> <span className="text-brand-500">SOCIETY</span>
            </p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.25em] text-steel">{SITE.tagline}</p>
          </div>
        </a>
        <nav className="flex items-center gap-2 sm:gap-6">
          <a href="#catalogo" className="hidden text-sm font-medium text-steel transition hover:text-white sm:block">Catálogo</a>
          <a href="#contacto" className="hidden text-sm font-medium text-steel transition hover:text-white sm:block">Contacto</a>
          <WhatsAppButton href={generalWhatsappUrl()} size="sm">
            <span className="hidden sm:inline">Escribinos</span>
            <span className="sm:hidden">WhatsApp</span>
          </WhatsAppButton>
        </nav>
      </div>
    </header>
  );
}
