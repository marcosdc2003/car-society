import { Lock, MapPin } from 'lucide-react';
import { SITE } from '../config/site.js';
import { generalWhatsappUrl } from '../lib/whatsapp.js';
import { InstagramIcon, WhatsAppIcon } from './icons.jsx';
import WhatsAppButton from './WhatsAppButton.jsx';

export default function Footer() {
  return (
    <footer id="contacto" className="relative mt-20 overflow-hidden border-t border-ink-700/70 bg-ink-900">
      <div className="absolute -top-24 left-1/2 h-48 w-2/3 -translate-x-1/2 rounded-full bg-brand-500/10 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-8 rounded-3xl border border-ink-700 bg-ink-950/60 p-6 sm:p-10 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-4xl font-extrabold uppercase italic leading-none text-white">
              ¿No sabés qué producto elegir?
            </h2>
            <p className="mt-3 max-w-xl text-steel">
              Contanos qué querés lograr (lavado, protección, interior, neumáticos) y te armamos la combinación ideal para tu auto.
            </p>
          </div>
          <WhatsAppButton href={generalWhatsappUrl()} size="lg">Hablar por WhatsApp</WhatsAppButton>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-6 border-t border-ink-700/70 pt-8 text-sm text-steel md:flex-row">
          <div className="flex items-center gap-3">
            <img src={SITE.logo} alt="" className="size-12 rounded-full" width="48" height="48" loading="lazy" />
            <div>
              <p className="font-display text-lg font-extrabold uppercase italic text-white">
                CAR <span className="text-brand-500">SOCIETY</span>
              </p>
              <p className="text-xs uppercase tracking-[0.25em]">{SITE.tagline}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-4 text-brand-500" /> {SITE.location}</span>
            <a href={generalWhatsappUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-white">
              <WhatsAppIcon className="size-4 text-brand-500" /> WhatsApp
            </a>
            {SITE.instagramUrl && (
              <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-white">
                <InstagramIcon className="size-4 text-brand-500" /> Instagram
              </a>
            )}
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-zinc-500">
          Precios en pesos uruguayos ($ UYU), sujetos a cambios y disponibilidad. Consultá stock por WhatsApp.
          <br />© {new Date().getFullYear()} {SITE.brand}. Las marcas mencionadas pertenecen a sus respectivos titulares.
        </p>
        <p className="mt-4 text-center">
          <a href="/admin" className="inline-flex items-center gap-1 text-[11px] text-zinc-600 transition hover:text-steel">
            <Lock className="size-3" /> Administración
          </a>
        </p>
      </div>
    </footer>
  );
}
