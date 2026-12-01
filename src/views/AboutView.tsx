import React from 'react';
import { PageTab } from '../types';
import { SectionHeading } from '../components/SectionHeading';
import { Reveal } from '../components/Reveal';

interface AboutViewProps {
  onSelectTab: (tab: PageTab) => void;
}

const VALUES = [
  {
    title: 'Ship, then refine',
    body: 'A working system in production teaches you more in a week than a quarter of design documents. We optimise for time-to-first-signal.',
    icon: 'M13 2 3 14h7l-1 8 10-12h-7l1-8Z',
  },
  {
    title: 'Own the outcome',
    body: 'We do not hand over a repo and disappear. Every engagement includes a measurement plan and a named engineer accountable for it.',
    icon: 'M12 2 4 6v6c0 5 3.4 9.3 8 10 4.6-.7 8-5 8-10V6l-8-4Z',
  },
  {
    title: 'Boring where it counts',
    body: 'Postgres, typed interfaces, deterministic deploys. Novelty belongs in the product, not in the plumbing that keeps it alive.',
    icon: 'M4 7h16M4 12h16M4 17h10',
  },
  {
    title: 'Explain the trade-off',
    body: 'Every recommendation comes with the cost attached. If we cannot articulate what you give up, we have not finished thinking.',
    icon: 'M12 3v18M3 12h18',
  },
];

const MILESTONES = [
  { year: '2021', title: 'Founded in Ahmedabad', body: 'Three engineers, one thesis: most AI pilots fail on integration, not modelling.' },
  { year: '2022', title: 'First production LLM system', body: 'Shipped a retrieval pipeline for a logistics client handling 40k documents a day.' },
  { year: '2023', title: 'Platform practice opens', body: 'Standardised our delivery stack around typed contracts and observability-first deploys.' },
  { year: '2024', title: 'Clarivex.ai trained', body: 'A 6.1M-parameter transformer built in-house to keep inference costs predictable.' },
  { year: '2025', title: 'Multi-provider AI Workspace', body: 'One interface across Groq, OpenAI, Gemini, Qwen and local Ollama runtimes.' },
];

const STATS = [
  { value: '40+', label: 'Systems shipped' },
  { value: '9', label: 'Industries served' },
  { value: '6.1M', label: 'Params in Clarivex.ai' },
  { value: '99.9%', label: 'Deploy uptime' },
];

export const AboutView: React.FC<AboutViewProps> = ({ onSelectTab }) => {
  return (
    <div className="page-top">
      {/* Hero */}
      <section className="section">
        <div className="container">
          <div className="grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <Reveal>
              <span className="eyebrow">About Clarivex</span>
              <h1 className="display-1 mt-5 text-balance">
                An engineering studio that treats AI as <span className="grad-text">infrastructure</span>, not theatre.
              </h1>
              <p className="lede mt-6 max-w-xl">
                We are a small, senior team building production software where machine learning has to survive contact
                with real users, real latency budgets and real budgets.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <button type="button" className="btn btn-primary" onClick={() => onSelectTab('contact')}>
                  Talk to an engineer
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => onSelectTab('services')}>
                  See capabilities
                </button>
              </div>
            </Reveal>

            <Reveal delay={120}>
              <div className="card card-pad relative overflow-hidden">
                <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[var(--accent)] opacity-[0.14] blur-3xl" />
                <p className="eyebrow">Operating principle</p>
                <p className="mt-4 text-lg leading-relaxed text-[var(--text)]">
                  &ldquo;If a model cannot be monitored, rolled back and costed per request, it is a demo &mdash; not a
                  product.&rdquo;
                </p>
                <div className="mt-6 flex items-center gap-3 border-t border-[var(--border)] pt-5">
                  <div className="grid h-10 w-10 place-items-center rounded-full bg-[var(--tint-accent-strong)] text-sm font-semibold text-[var(--accent)]">
                    CX
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[var(--text)]">Clarivex engineering charter</p>
                    <p className="text-xs text-[var(--text-dim)]">Ahmedabad, India</p>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          <dl className="mt-16 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--border)] md:grid-cols-4">
            {STATS.map(stat => (
              <div key={stat.label} className="bg-[var(--surface)] px-5 py-6">
                <dt className="text-xs uppercase tracking-[0.14em] text-[var(--text-dim)]">{stat.label}</dt>
                <dd className="mt-2 font-display text-3xl font-semibold text-[var(--text)]">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Values */}
      <section className="section border-t border-[var(--border)]">
        <div className="container">
          <SectionHeading
            eyebrow="How we work"
            title="Four rules we do not negotiate"
            description="These are the constraints that keep delivery honest when timelines get tight."
          />
          <div className="mt-12 grid gap-5 sm:grid-cols-2">
            {VALUES.map((value, i) => (
              <Reveal key={value.title} delay={i * 70}>
                <article className="card card-pad h-full">
                  <div className="grid h-11 w-11 place-items-center rounded-[var(--radius)] bg-[var(--tint-accent-strong)]">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="var(--accent)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d={value.icon} />
                    </svg>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-[var(--text)]">{value.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{value.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="section border-t border-[var(--border)]">
        <div className="container">
          <SectionHeading
            eyebrow="Trajectory"
            title="Five years of compounding"
            description="Each step added a capability we still rely on today."
          />
          <ol className="mt-12 grid gap-4 md:grid-cols-5">
            {MILESTONES.map((m, i) => (
              <Reveal key={m.year} delay={i * 60}>
                <li className="card card-pad h-full">
                  <span className="font-mono text-xs tracking-[0.16em] text-[var(--accent)]">{m.year}</span>
                  <h3 className="mt-3 text-base font-semibold text-[var(--text)]">{m.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">{m.body}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* CTA */}
      <section className="section border-t border-[var(--border)]">
        <div className="container">
          <div className="card card-pad-lg relative overflow-hidden text-center">
            <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-2/3 rounded-full bg-[var(--accent)] opacity-[0.12] blur-3xl" />
            <h2 className="display-2 text-balance">Want the long version?</h2>
            <p className="lede mx-auto mt-4 max-w-xl">
              We will walk you through the architecture decisions behind a system close to your problem.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button type="button" className="btn btn-primary" onClick={() => onSelectTab('contact')}>
                Book a technical call
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onSelectTab('workspace')}>
                Try the AI Workspace
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
