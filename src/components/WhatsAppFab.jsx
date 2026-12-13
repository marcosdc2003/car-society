import { generalWhatsappUrl } from '../lib/whatsapp.js';
import { WhatsAppIcon } from './icons.jsx';

export default function WhatsAppFab() {
  return (
    <a
      href={generalWhatsappUrl()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escribinos por WhatsApp"
      className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-brand-500 text-white shadow-xl shadow-brand-500/30 ring-4 ring-ink-950 transition hover:scale-105 hover:bg-brand-600"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/40 [animation-duration:2.5s]" />
      <WhatsAppIcon className="relative size-7" />
    </a>
  );
}
