import React, { useState } from 'react';
import { PageTab } from '../types';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';

interface CareersViewProps {
  onSelectTab: (tab: PageTab) => void;
}

interface Job {
  id: string;
  title: string;
  team: string;
  location: string;
  type: string;
  experience: string;
  summary: string;
  stack: string[];
  emailSubject: string;
}

const JOBS: Job[] = [
  {
    id: 'ml',
    title: 'AI / ML Engineer',
    team: 'Applied AI',
    location: 'Remote / Ahmedabad',
    type: 'Full-time',
    experience: '2+ years',
    summary: 'Own retrieval pipelines and evaluation harnesses end to end, from dataset curation to production latency budgets.',
    stack: ['Python', 'PyTorch', 'pgvector', 'FastAPI'],
    emailSubject: 'Application: AI/ML Engineer',
  },
  {
    id: 'fullstack',
    title: 'Full Stack Developer',
    team: 'Platform',
    location: 'Remote / Ahmedabad',
    type: 'Full-time',
    experience: '2+ years',
    summary: 'Build the typed contracts and interfaces that sit between our models and the people who use them.',
    stack: ['TypeScript', 'React', 'Node', 'Postgres'],
    emailSubject: 'Application: Full Stack Developer',
  },
  {
    id: 'design',
    title: 'Product Designer (UI/UX)',
    team: 'Design',
    location: 'Remote / Ahmedabad',
    type: 'Full-time',
    experience: '2+ years',
    summary: 'Design interfaces for probabilistic systems — where the answer is sometimes wrong and the UI has to say so.',
    stack: ['Figma', 'Design systems', 'Prototyping'],
    emailSubject: 'Application: Product Designer',
  },
  {
    id: 'bd',
    title: 'Business Development Executive',
    team: 'Growth',
    location: 'Ahmedabad (Hybrid)',
    type: 'Full-time',
    experience: '1–3 years',
    summary: 'Translate messy operational problems into scoped engagements our engineers can actually deliver.',
    stack: ['Discovery', 'Scoping', 'Enterprise sales'],
    emailSubject: 'Application: Business Development',
  },
];

const PERKS = [
  { t: 'Four-day deep work', b: 'Fridays are for learning, open source or paying down debt — no standups.' },
  { t: 'Hardware of choice', b: 'Pick your machine and peripherals. Refresh every two years.' },
  { t: 'Real ownership', b: 'You talk to the client, you ship the feature, you see the metric move.' },
  { t: 'Learning budget', b: '₹60k a year for courses, books and conferences, no approval chain.' },
];

const HIRING_STEPS = [
  { n: '01', t: 'Intro call', b: '30 minutes with an engineer, not a recruiter. Scope and expectations both ways.' },
  { n: '02', t: 'Craft exercise', b: 'A paid, time-boxed task drawn from real work. No whiteboard puzzles.' },
  { n: '03', t: 'Deep dive', b: 'Walk us through a system you built. We will push on the trade-offs.' },
  { n: '04', t: 'Offer', b: 'Compensation, level and growth path in writing within 48 hours.' },
];

export const CareersView: React.FC<CareersViewProps> = ({ onSelectTab }) => {
  const [copied, setCopied] = useState<string | null>(null);

  /**
   * A `mailto:` link silently does nothing when the visitor has no mail client
   * registered — common on desktop. Copy the address instead so the click always
   * produces a visible result, and let the mailto attempt proceed as normal.
   */
  const handleApply = async (subject: string) => {
    try {
      await navigator.clipboard.writeText('hello@clarivex.ai');
      setCopied(subject);
      window.setTimeout(() => setCopied(null), 4000);
    } catch {
      // Clipboard can be blocked; the mailto link still fires.
    }
  };

  return (
    <div className="page-top">
      <section className="section">
        <div className="container">
          <Reveal>
            <span className="eyebrow">Careers</span>
            <h1 className="display-1 mt-5 max-w-3xl text-balance">
              Small team. <span className="grad-text">Deep ownership.</span> Work that ships.
            </h1>
            <p className="lede mt-6 max-w-2xl">
              Four open roles. You will not be one of forty people on a call. You will own a surface, talk to the
              people using it, and see the numbers move.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#open-roles" className="btn btn-primary">See open roles</a>
              <button type="button" className="btn btn-ghost" onClick={() => onSelectTab('about')}>
                How we work
              </button>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section border-t border-[var(--border)]" id="open-roles">
        <div className="container">
          <SectionHeading
            eyebrow="Open positions"
            title="We are hiring"
            description="Every role is full-time and open to remote candidates within IST ±4 hours."
          />

          <div className="mt-12 space-y-4">
            {JOBS.map((job, i) => (
              <Reveal key={job.id} delay={i * 60}>
                <article className="card card-hover card-pad">
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="chip chip-accent">{job.team}</span>
                        <span className="chip">{job.location}</span>
                        <span className="chip">{job.type}</span>
                        <span className="chip">{job.experience}</span>
                      </div>
                      <h3 className="mt-4 text-xl font-semibold text-[var(--text)]">{job.title}</h3>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">{job.summary}</p>
                      <ul className="mt-4 flex flex-wrap gap-2">
                        {job.stack.map(s => (
                          <li key={s} className="chip">{s}</li>
                        ))}
                      </ul>
                    </div>

                    <a
                      href={`mailto:hello@clarivex.ai?subject=${encodeURIComponent(job.emailSubject)}`}
                      onClick={() => handleApply(job.emailSubject)}
                      className="btn btn-primary w-full shrink-0 lg:w-auto"
                      aria-live="polite"
                    >
                      {copied === job.emailSubject ? 'Email copied' : 'Apply now'}
                      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </a>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section border-t border-[var(--border)]">
        <div className="container">
          <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <SectionHeading eyebrow="Process" title="Four steps, two weeks" />
              <ol className="mt-8 space-y-3">
                {HIRING_STEPS.map((step, i) => (
                  <Reveal key={step.n} delay={i * 60}>
                    <li className="flex gap-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
                      <span className="font-mono text-xs text-[var(--accent)]">{step.n}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text)]">{step.t}</p>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">{step.b}</p>
                      </div>
                    </li>
                  </Reveal>
                ))}
              </ol>
            </div>

            <div>
              <SectionHeading eyebrow="Benefits" title="What we actually provide" />
              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                {PERKS.map((perk, i) => (
                  <Reveal key={perk.t} delay={i * 60}>
                    <div className="card-flat h-full p-4">
                      <p className="text-sm font-semibold text-[var(--text)]">{perk.t}</p>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">{perk.b}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section border-t border-[var(--border)]">
        <div className="container">
          <div className="card card-pad-lg relative overflow-hidden text-center">
            <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-48 w-2/3 rounded-full bg-[var(--accent)] opacity-[0.12] blur-3xl" />
            <h2 className="display-2 text-balance">Nothing fits?</h2>
            <p className="lede mx-auto mt-4 max-w-xl">
              Send an open application. Tell us what you have built and what you want to build next.
            </p>
            <a
              href="mailto:hello@clarivex.ai?subject=Open%20Application"
              onClick={() => handleApply('Open Application')}
              className="btn btn-primary mt-8"
              aria-live="polite"
            >
              {copied === 'Open Application' ? 'Email copied' : 'Send open application'}
            </a>
            <p className="mt-4 text-xs text-[var(--text-dim)]">
              Or write to <span className="text-[var(--text-soft)]">hello@clarivex.ai</span>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
