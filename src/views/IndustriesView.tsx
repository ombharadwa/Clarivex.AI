import React, { useState } from 'react';
import { PageTab } from '../types';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';

interface IndustriesViewProps {
  onSelectTab: (tab: PageTab) => void;
}

interface Industry {
  id: string;
  name: string;
  tagline: string;
  challenge: string;
  solution: string;
  outcomes: string[];
  icon: string;
}

const INDUSTRIES: Industry[] = [
  {
    id: 'healthcare',
    name: 'Healthcare',
    tagline: 'Clinical throughput without clinical risk',
    challenge: 'Fragmented records, manual triage and documentation load that pulls clinicians away from patients.',
    solution: 'Retrieval over consented records, ambient note capture, and triage scoring with a human in the loop.',
    outcomes: ['42% less charting time', 'HIPAA-aligned audit trail', 'Sub-2s retrieval'],
    icon: 'M12 3v18M3 12h18',
  },
  {
    id: 'finance',
    name: 'Finance & Banking',
    tagline: 'Decisions that survive an audit',
    challenge: 'Fraud patterns shift weekly while model governance and explainability requirements stay fixed.',
    solution: 'Streaming feature pipelines, calibrated risk scores, and per-decision reason codes.',
    outcomes: ['Real-time scoring', 'Explainable outputs', 'RBI-ready reporting'],
    icon: 'M4 19h16M7 19V9m5 10V5m5 14v-7',
  },
  {
    id: 'government',
    name: 'Government',
    tagline: 'Citizen services that actually resolve',
    challenge: 'Data locked in departmental silos and forms that citizens abandon halfway through.',
    solution: 'Unified citizen intake, document extraction, and multilingual assistance with escalation paths.',
    outcomes: ['60% faster intake', 'Silo-free search', 'Full traceability'],
    icon: 'M3 21h18M5 21V10l7-5 7 5v11M10 21v-6h4v6',
  },
  {
    id: 'retail',
    name: 'Retail & E-Commerce',
    tagline: 'Personalisation that pays for itself',
    challenge: 'Demand volatility, thin margins and recommendation systems that never leave the notebook.',
    solution: 'Demand forecasting, session-aware recommendations, and churn scoring wired into lifecycle tooling.',
    outcomes: ['+18% conversion', 'Lower stockouts', 'Per-SKU forecasts'],
    icon: 'M6 6h15l-1.5 9h-12L6 6Zm0 0L5 3H2m6 18a1 1 0 1 0 0-2 1 1 0 0 0 0 2Zm10 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z',
  },
  {
    id: 'education',
    name: 'Education',
    tagline: 'Adaptive paths, measurable gains',
    challenge: 'One syllabus for every learner, plus grading and admin work that scales linearly with enrolment.',
    solution: 'Adaptive practice generation, mastery tracking, and assisted grading with rubric anchoring.',
    outcomes: ['Per-learner paths', 'Rubric-consistent grading', 'Teacher dashboards'],
    icon: 'M12 4 2 9l10 5 10-5-10-5Zm0 9v7m-6-4v-4m12 4v-4',
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing',
    tagline: 'Uptime you can schedule',
    challenge: 'Unplanned downtime and visual QA that depends on operator attention at the end of a shift.',
    solution: 'Sensor-based failure prediction, edge vision inspection, and maintenance scheduling integration.',
    outcomes: ['Predictive alerts', 'Edge inference', 'Defect traceability'],
    icon: 'M3 21h18M4 21V10l5 3V10l5 3V7l6 4v10',
  },
  {
    id: 'logistics',
    name: 'Logistics',
    tagline: 'Every route accounted for',
    challenge: 'Route plans that ignore live traffic and ETAs customers stop trusting.',
    solution: 'Constraint-aware routing, ETA models trained on your own delivery history, and exception triage.',
    outcomes: ['-12% fuel spend', 'Live ETA accuracy', 'Exception queues'],
    icon: 'M3 7h11v8H3V7Zm11 3h4l3 3v2h-7v-5ZM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  },
];

export const IndustriesView: React.FC<IndustriesViewProps> = ({ onSelectTab }) => {
  const [active, setActive] = useState<string>(INDUSTRIES[0].id);
  const current = INDUSTRIES.find(i => i.id === active) ?? INDUSTRIES[0];

  return (
    <div className="page-top">
      <section className="section">
        <div className="container">
          <Reveal>
            <span className="eyebrow">Industry solutions</span>
            <h1 className="display-1 mt-5 max-w-3xl text-balance">
              Domain constraints first, <span className="grad-text">models second</span>.
            </h1>
            <p className="lede mt-6 max-w-2xl">
              Seven sectors, each with its own regulatory surface and operational rhythm. Pick one to see the
              friction we remove and the outcomes we measure.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 lg:grid-cols-[320px_1fr] lg:items-start">
            {/* Selector */}
            <Reveal>
              <div className="snap-rail flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0" role="tablist" aria-label="Industries">
                {INDUSTRIES.map(ind => {
                  const isActive = ind.id === active;
                  return (
                    <button
                      key={ind.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActive(ind.id)}
                      className={`flex shrink-0 items-center gap-3 rounded-[var(--radius)] border px-4 py-3 text-left text-sm transition-colors lg:w-full ${
                        isActive
                          ? 'border-[var(--accent)] bg-[var(--tint-accent-strong)] text-[var(--text)]'
                          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
                      }`}
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke={isActive ? 'var(--accent)' : 'currentColor'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d={ind.icon} />
                      </svg>
                      <span className="whitespace-nowrap font-medium lg:whitespace-normal">{ind.name}</span>
                    </button>
                  );
                })}
              </div>
            </Reveal>

            {/* Detail */}
            <Reveal delay={100}>
              <div className="card card-pad-lg">
                <p className="eyebrow">{current.name}</p>
                <h2 className="display-2 mt-3 text-balance">{current.tagline}</h2>

                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg-soft)] p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--warn)]">The friction</p>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{current.challenge}</p>
                  </div>
                  <div className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--bg-soft)] p-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-3)]">What we build</p>
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">{current.solution}</p>
                  </div>
                </div>

                <ul className="mt-6 flex flex-wrap gap-2">
                  {current.outcomes.map(o => (
                    <li key={o} className="chip">{o}</li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-wrap gap-3 border-t border-[var(--border)] pt-6">
                  <button type="button" className="btn btn-primary" onClick={() => onSelectTab('contact')}>
                    Scope this industry
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => onSelectTab('services')}>
                    See capabilities
                  </button>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="section border-t border-[var(--border)]">
        <div className="container">
          <SectionHeading
            eyebrow="Cross-cutting"
            title="What every engagement shares"
            description="Regardless of sector, the delivery spine is the same."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { t: 'Discovery sprint', b: 'Two weeks to map data sources, constraints and the single metric that matters.' },
              { t: 'Evaluation harness', b: 'A labelled test set before any model work, so quality is a number, not an opinion.' },
              { t: 'Observability', b: 'Traces, cost per request and drift alerts wired in from the first deploy.' },
              { t: 'Human escalation', b: 'Every automated path has a documented hand-off to a person.' },
              { t: 'Rollback plan', b: 'Versioned prompts and models with one-command revert.' },
              { t: 'Handover', b: 'Runbooks, architecture notes and pairing sessions with your team.' },
            ].map((item, i) => (
              <Reveal key={item.t} delay={i * 60}>
                <article className="card card-pad h-full">
                  <h3 className="text-base font-semibold text-[var(--text)]">{item.t}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{item.b}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
