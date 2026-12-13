import { ArrowRight, MessageCircle, ShieldCheck, Sparkles } from 'lucide-react';
import { SITE } from '../config/site.js';
import { generalWhatsappUrl } from '../lib/whatsapp.js';
import WhatsAppButton from './WhatsAppButton.jsx';

export default function Hero({ productCount }) {
  return (
    <section className="relative overflow-hidden border-b border-ink-700/70">
      <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_75%)]" />
      <div className="absolute -top-40 right-0 h-[480px] w-[480px] rounded-full bg-brand-500/15 blur-[120px]" />
      <div className="absolute -bottom-40 -left-20 h-[360px] w-[360px] rounded-full bg-zinc-500/10 blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_1fr] md:py-20 lg:py-24">
        <div className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-400">
            <span className="size-1.5 rounded-full bg-brand-500" /> Detailing · {SITE.location}
          </span>
          <h1 className="mt-5 font-display text-5xl font-extrabold uppercase italic leading-[0.9] tracking-tight sm:text-6xl lg:text-7xl">
            <span className="text-chrome-gradient">Cuidá tu auto</span>
            <br />
            <span className="text-brand-500">como un profesional</span>
          </h1>
          <p className="mt-5 max-w-xl text-base text-steel sm:text-lg">
            Productos de detailing y limpieza automotriz <strong className="text-chrome">Vonixx</strong> y accesorios
            seleccionados. Elegí, consultá por WhatsApp y te asesoramos para que logres el mejor resultado.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#catalogo"
              className="inline-flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-800 px-6 py-3.5 font-semibold text-white transition hover:border-brand-500/60 hover:bg-ink-700"
            >
              Ver catálogo <ArrowRight className="size-4" />
            </a>
            <WhatsAppButton href={generalWhatsappUrl()} size="lg">Consultar por WhatsApp</WhatsAppButton>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-ink-700/70 pt-6">
            {[
              { icon: Sparkles, value: `${productCount}+`, label: 'productos' },
              { icon: ShieldCheck, value: '$ UYU', label: 'precios en pesos' },
              { icon: MessageCircle, value: 'Directo', label: 'atención por WhatsApp' },
            ].map(({ icon: Icon, value, label }) => (
              <div key={label}>
                <Icon className="mb-2 size-5 text-brand-500" />
                <dt className="sr-only">{label}</dt>
                <dd className="font-display text-2xl font-extrabold italic text-white">{value}</dd>
                <dd className="text-xs text-steel">{label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative order-first mx-auto w-full max-w-[220px] animate-fade-up [animation-delay:120ms] sm:max-w-xs md:order-none md:max-w-md">
          <div className="absolute inset-6 rounded-full bg-brand-500/25 blur-3xl" />
          <div className="relative rounded-full p-1.5 [background:conic-gradient(from_200deg,#f97316,#27272a_30%,#e4e4e7_55%,#27272a_75%,#f97316)]">
            {/* Espacio del logo circular — reemplazá /public/logo.webp por tu archivo final */}
            <img
              src={SITE.logo}
              alt={`${SITE.brand} — ${SITE.tagline}`}
              className="aspect-square w-full rounded-full bg-ink-950 object-cover"
              width="640"
              height="640"
              fetchPriority="high"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
