import React, { useEffect, useState } from 'react';
import { PageTab } from '../types';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { AI_SERVICES, SOFTWARE_SOLUTIONS } from '../data/services';
import type { ServiceItem } from '../types';
import {
  Bot,
  Zap,
  Cpu,
  TrendingUp,
  Sparkles,
  FileText,
  Globe,
  Layers,
  Cloud,
  Smartphone,
  ArrowRight,
  Check,
  Clock,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  Bot,
  Zap,
  Cpu,
  TrendingUp,
  Sparkles,
  FileText,
  Globe,
  Layers,
  Cloud,
  Smartphone,
};

interface ServicesViewProps {
  onSelectTab: (tab: PageTab) => void;
}

const ServiceCard: React.FC<{
  service: ServiceItem;
  index: number;
  onOpen: (service: ServiceItem) => void;
}> = ({ service, index, onOpen }) => {
  const Icon = ICONS[service.icon] ?? Bot;
  const isAI = service.tag === 'AI SERVICE';

  return (
    <Reveal delay={index * 55}>
      <button
        type="button"
        onClick={() => onOpen(service)}
        aria-label={`View details for ${service.name}`}
        className="card card-hover group flex h-full w-full cursor-pointer flex-col p-6 text-left"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--accent)]">{service.num}</span>
          <span className={isAI ? 'chip chip-accent' : 'chip chip-cyan'}>{isAI ? 'AI' : 'Software'}</span>
        </div>

        <div
          className="mt-5 grid h-11 w-11 place-items-center rounded-[var(--radius)] transition-transform duration-300 group-hover:scale-105"
          style={{
            background: isAI ? 'var(--tint-accent)' : 'var(--tint-cyan)',
            color: isAI ? 'var(--accent-soft)' : 'var(--accent-2-soft)',
          }}
        >
          <Icon className="h-5 w-5" />
        </div>

        <h3 className="mt-4 text-base font-semibold text-[var(--text)]">{service.name}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--text-muted)]">{service.desc}</p>

        <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-2)] transition-transform duration-300 group-hover:translate-x-1">
          View details <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </button>
    </Reveal>
  );
};

const ServiceDetail: React.FC<{
  service: ServiceItem;
  onClose: () => void;
  onSelectTab: (tab: PageTab) => void;
}> = ({ service, onClose, onSelectTab }) => {
  const Icon = ICONS[service.icon] ?? Bot;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center overflow-y-auto p-4 sm:p-8"
      style={{ background: 'rgba(4,7,18,0.72)', backdropFilter: 'blur(8px)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="service-detail-title"
      onClick={onClose}
    >
      <div
        className="card my-auto w-full max-w-3xl p-6 sm:p-9"
        style={{ background: 'var(--elevated)' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className="grid h-12 w-12 shrink-0 place-items-center rounded-[var(--radius)]"
              style={{ background: 'var(--tint-accent)', color: 'var(--accent-soft)' }}
            >
              <Icon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--accent)]">{service.num}</span>
                <span className={service.tag === 'AI SERVICE' ? 'chip chip-accent' : 'chip chip-cyan'}>
                  {service.tag}
                </span>
              </div>
              <h2 id="service-detail-title" className="display-3 mt-1.5">
                {service.name}
              </h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close details" className="btn btn-quiet shrink-0 !p-2.5">
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-[var(--text-soft)]">{service.detail.overview}</p>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {service.detail.outcomes.map(o => (
            <div key={o.label} className="card-flat p-4">
              <div className="text-base font-semibold text-[var(--text)]">{o.value}</div>
              <div className="mt-0.5 text-[11px] uppercase tracking-[0.12em] text-[var(--text-dim)]">{o.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-7">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-2)]">What you get</h3>
          <ul className="mt-3 space-y-2.5">
            {service.detail.deliverables.map(d => (
              <li key={d} className="flex items-start gap-2.5 text-sm text-[var(--text-soft)]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-3)]" />
                <span>{d}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-7">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-2)]">Stack</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {service.detail.stack.map(s => (
              <span key={s} className="chip">{s}</span>
            ))}
          </div>
        </div>

        <div className="mt-7 flex items-center gap-2.5 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3">
          <Clock className="h-4 w-4 shrink-0 text-[var(--accent-2)]" />
          <span className="text-sm text-[var(--text-soft)]">
            Typical timeline: <strong className="text-[var(--text)]">{service.detail.timeline}</strong>
          </span>
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectTab('contact');
            }}
            className="btn btn-primary"
          >
            Discuss this service <ArrowRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={onClose} className="btn btn-ghost">
            Back to all services
          </button>
        </div>
      </div>
    </div>
  );
};

export const ServicesView: React.FC<ServicesViewProps> = ({ onSelectTab }) => {
  const [active, setActive] = useState<ServiceItem | null>(null);

  return (
    <div className="page-top">
      <section className="section">
        <div className="container">
          <Reveal>
            <span className="eyebrow">What we build</span>
            <h1 className="display-1 mt-5 max-w-3xl text-balance">
              Ten capabilities, <span className="grad-text">one engineering team</span>.
            </h1>
            <p className="lede mt-6 max-w-2xl">
              Open any service to see the deliverables, the stack and a realistic timeline. No brochure
              language — just what lands in your repository.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section border-t border-[var(--border)]">
        <div className="container">
          <SectionHeading
            eyebrow="AI services"
            title="Artificial intelligence"
            description="Applied machine learning where the output has to be measurable."
          />
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {AI_SERVICES.map((svc, idx) => (
              <ServiceCard key={svc.id} service={svc} index={idx} onOpen={setActive} />
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t border-[var(--border)] bg-[var(--bg-soft)]">
        <div className="container">
          <SectionHeading
            eyebrow="Software development"
            title="Enterprise software"
            description="The plumbing that makes the intelligence usable, observable and maintainable."
          />
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SOFTWARE_SOLUTIONS.map((sol, idx) => (
              <ServiceCard key={sol.id} service={sol} index={idx} onOpen={setActive} />
            ))}
          </div>

          <Reveal delay={120}>
            <div className="card card-pad-lg relative mt-14 overflow-hidden text-center">
              <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-2/3 rounded-full bg-[var(--accent)] opacity-[0.12] blur-3xl" />
              <h2 className="display-2 text-balance">Need something custom?</h2>
              <p className="lede mx-auto mt-4 max-w-xl">
                Our architects will scope a production-ready system against your actual workflows, not a
                template.
              </p>
              <button type="button" onClick={() => onSelectTab('contact')} className="btn btn-primary mt-8">
                Book a consultation <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      {active && <ServiceDetail service={active} onClose={() => setActive(null)} onSelectTab={onSelectTab} />}
    </div>
  );
};
