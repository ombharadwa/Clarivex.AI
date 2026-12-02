import React, { useState } from 'react';
import { PageTab } from '../types';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Accordion } from '../components/Accordion';
import { ArrowRight, Check, Sparkles, Building2, Rocket, Minus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface PricingViewProps {
  onSelectTab: (tab: PageTab) => void;
}

interface Plan {
  id: string;
  name: string;
  tagline: string;
  price: string;
  cadence: string;
  icon: LucideIcon;
  featured?: boolean;
  bestFor: string;
  includes: string[];
  excludes?: string[];
}

const PLANS: Plan[] = [
  {
    id: 'sprint',
    name: 'Fixed Sprint',
    tagline: 'A scoped outcome, delivered in weeks.',
    price: '₹4L',
    cadence: 'per 4-week sprint',
    icon: Rocket,
    bestFor: 'Validating one workflow or shipping a first AI feature.',
    includes: [
      'One dedicated engineer + architect review',
      'Discovery workshop and written scope',
      'Working software at the end of every sprint',
      'Deployment to your cloud or ours',
      'Two weeks of post-launch support',
    ],
    excludes: ['Dedicated squad', '24/7 on-call'],
  },
  {
    id: 'squad',
    name: 'Dedicated Squad',
    tagline: 'A full product team, embedded with yours.',
    price: '₹12L',
    cadence: 'per month',
    icon: Sparkles,
    featured: true,
    bestFor: 'Building and scaling a production AI product.',
    includes: [
      'Three to five engineers, plus design and QA',
      'Named tech lead and weekly demos',
      'Shared Slack channel and async updates',
      'CI/CD, observability and on-call rotation',
      'Quarterly architecture and security review',
      'Priority access to the Clarivex.ai runtime',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Multi-team programmes with governance.',
    price: 'Custom',
    cadence: 'annual engagement',
    icon: Building2,
    bestFor: 'Regulated enterprises running several AI workstreams.',
    includes: [
      'Multiple squads under one programme',
      'Solution architecture and data governance',
      'Security review, DPIA and compliance support',
      'Private model hosting and fine-tuning',
      'Executive reporting and roadmap planning',
      '99.9% uptime SLA with named escalation',
    ],
  },
];

const COMPARISON: { feature: string; sprint: string | boolean; squad: string | boolean; enterprise: string | boolean }[] = [
  { feature: 'Discovery and written scope', sprint: true, squad: true, enterprise: true },
  { feature: 'Dedicated engineers', sprint: '1', squad: '3–5', enterprise: 'Multiple squads' },
  { feature: 'Design and QA included', sprint: false, squad: true, enterprise: true },
  { feature: 'Weekly demos', sprint: true, squad: true, enterprise: true },
  { feature: 'Private model hosting', sprint: false, squad: 'Optional', enterprise: true },
  { feature: 'Security and compliance review', sprint: false, squad: 'Quarterly', enterprise: 'Continuous' },
  { feature: 'Uptime SLA', sprint: false, squad: '99.5%', enterprise: '99.9%' },
  { feature: 'On-call rotation', sprint: false, squad: true, enterprise: true },
];

const FAQ = [
  {
    question: 'How do you decide which model to use?',
    answer:
      'We start from the constraint, not the brand. If the task needs broad world knowledge we route to a hosted frontier model; if it needs to stay inside your network we run Clarivex.ai or a fine-tuned open model on your infrastructure. Most production systems end up using both, with a router deciding per request.',
  },
  {
    question: 'What happens to the code and the data?',
    answer:
      'You own both. Code is delivered in your repository from day one, and every model artefact, prompt and evaluation set is handed over at the end of the engagement. We do not train shared models on your data.',
  },
  {
    question: 'Can we start smaller than a full sprint?',
    answer:
      'Yes. A two-week paid discovery produces a written technical scope, a costed plan, and a working prototype of the riskiest part. If you decide not to continue, you keep all of it.',
  },
  {
    question: 'How quickly can a squad start?',
    answer:
      'Usually within two weeks of a signed scope. Discovery can often begin the same week, since it only needs a technical stakeholder and access to sample data.',
  },
  {
    question: 'Do you work with our existing team?',
    answer:
      'That is the default. We embed in your repository, your standups and your ticket tracker, and we write documentation as we go so your engineers can take ownership without a handover project.',
  },
];

const Cell: React.FC<{ value: string | boolean }> = ({ value }) => {
  if (value === true) {
    return <Check className="mx-auto h-4 w-4" style={{ color: 'var(--accent-3)' }} aria-label="Included" />;
  }
  if (value === false) {
    return <Minus className="mx-auto h-4 w-4" style={{ color: 'var(--faint)' }} aria-label="Not included" />;
  }
  return (
    <span className="text-[12.5px] font-medium" style={{ color: 'var(--fg-soft)' }}>
      {value}
    </span>
  );
};

export const PricingView: React.FC<PricingViewProps> = ({ onSelectTab }) => {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="page-top">
      {/* Hero */}
      <section className="relative overflow-hidden border-b" style={{ borderColor: 'var(--line)' }}>
        <div className="pointer-events-none absolute inset-0">
          <div className="orb orb-violet -right-32 -top-32 h-[420px] w-[420px]" />
          <div className="grid-backdrop absolute inset-0" />
        </div>

        <div className="container-x relative z-10 py-16 sm:py-20">
          <Reveal animation="fade-up">
            <span className="eyebrow mb-4">Engagement Models</span>
            <h1 className="display-1 mb-4 max-w-3xl" style={{ color: 'var(--fg)' }}>
              Pricing that matches <span className="grad-text">how you build</span>
            </h1>
            <p className="lede max-w-xl">
              Three ways to work with us. Every engagement starts with a written scope, so you know
              exactly what ships before any invoice is raised.
            </p>
          </Reveal>

          <Reveal animation="fade-up" delay={100}>
            <div className="mt-8 inline-flex items-center gap-1 rounded-xl p-1" style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}>
              {[
                { label: 'Monthly', value: false },
                { label: 'Annual · save 15%', value: true },
              ].map(opt => (
                <button
                  key={opt.label}
                  onClick={() => setAnnual(opt.value)}
                  aria-pressed={annual === opt.value}
                  className="cursor-pointer rounded-lg px-3.5 py-1.5 text-[12.5px] font-medium transition-colors"
                  style={{
                    background: annual === opt.value ? 'var(--surface)' : 'transparent',
                    color: annual === opt.value ? 'var(--fg)' : 'var(--muted)',
                    boxShadow: annual === opt.value ? 'var(--shadow-xs)' : 'none',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Plans */}
      <section className="container-x section-y">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {PLANS.map((plan, i) => {
            const Icon = plan.icon;
            return (
              <Reveal key={plan.id} animation="fade-up" delay={i * 80}>
                <div
                  className="card relative flex h-full flex-col p-6 sm:p-7"
                  style={
                    plan.featured
                      ? { borderColor: 'var(--line-accent)', boxShadow: 'var(--glow)' }
                      : undefined
                  }
                >
                  {plan.featured && (
                    <span
                      className="absolute right-5 top-5 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
                      style={{ background: 'var(--tint-accent-strong)', color: 'var(--accent-soft)' }}
                    >
                      Most chosen
                    </span>
                  )}

                  <span
                    className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{
                      background: plan.featured ? 'var(--tint-accent-strong)' : 'var(--surface-2)',
                      border: '1px solid var(--line)',
                      color: plan.featured ? 'var(--accent-soft)' : 'var(--muted)',
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>

                  <h2 className="text-[17px] font-semibold" style={{ color: 'var(--fg)' }}>
                    {plan.name}
                  </h2>
                  <p className="mt-1 text-[13px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {plan.tagline}
                  </p>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-[30px] font-bold leading-none tracking-tight" style={{ color: 'var(--fg)' }}>
                      {plan.price === 'Custom'
                        ? 'Custom'
                        : annual
                          ? plan.price.replace(/\d+/, m => String(Math.round(Number(m) * 0.85)))
                          : plan.price}
                    </span>
                    <span className="text-[12px]" style={{ color: 'var(--faint)' }}>
                      {plan.cadence}
                    </span>
                  </div>

                  <p
                    className="mt-4 rounded-lg px-3 py-2 text-[12px] leading-relaxed"
                    style={{ background: 'var(--surface-2)', color: 'var(--fg-soft)' }}
                  >
                    <span className="font-semibold" style={{ color: 'var(--fg)' }}>
                      Best for:
                    </span>{' '}
                    {plan.bestFor}
                  </p>

                  <ul className="mt-5 flex-1 space-y-2.5">
                    {plan.includes.map(item => (
                      <li key={item} className="flex items-start gap-2 text-[12.5px] leading-relaxed" style={{ color: 'var(--fg-soft)' }}>
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent-3)' }} />
                        <span>{item}</span>
                      </li>
                    ))}
                    {plan.excludes?.map(item => (
                      <li key={item} className="flex items-start gap-2 text-[12.5px] leading-relaxed" style={{ color: 'var(--faint)' }}>
                        <Minus className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => onSelectTab('contact')}
                    className={`btn mt-6 w-full ${plan.featured ? 'btn-primary' : 'btn-ghost'}`}
                  >
                    Start a conversation
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>

        <p className="mt-6 text-center text-[12px]" style={{ color: 'var(--faint)' }}>
          Indicative pricing in INR, exclusive of taxes. Final scope and cost are confirmed in writing
          after discovery.
        </p>
      </section>

      {/* Comparison */}
      <section className="border-y" style={{ background: 'var(--bg-soft)', borderColor: 'var(--line)' }}>
        <div className="container-x section-y">
          <SectionHeading
            eyebrow="Side by side"
            title={<>What is <span className="grad-text">included</span></>}
            description="The same engineering standards apply to every model — only the team size and governance change."
          />

          <Reveal animation="fade-up" delay={80}>
            <div className="mt-10 overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr>
                    <th className="pb-3 pr-4 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--faint)' }}>
                      Feature
                    </th>
                    {['Fixed Sprint', 'Dedicated Squad', 'Enterprise'].map(h => (
                      <th
                        key={h}
                        className="pb-3 px-3 text-center text-[11px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--faint)' }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map(row => (
                    <tr key={row.feature} style={{ borderTop: '1px solid var(--line-soft)' }}>
                      <td className="py-3 pr-4 text-[13px]" style={{ color: 'var(--fg-soft)' }}>
                        {row.feature}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <Cell value={row.sprint} />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <Cell value={row.squad} />
                      </td>
                      <td className="px-3 py-3 text-center">
                        <Cell value={row.enterprise} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-x section-y">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow="Questions"
              title={<>Before you <span className="grad-text">commit</span></>}
              description="The things every technical stakeholder asks us in the first call."
            />
          </div>
          <div className="lg:col-span-8">
            <Reveal animation="fade-up">
              <Accordion items={FAQ} />
            </Reveal>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-x pb-20">
        <Reveal animation="scale">
          <div
            className="rounded-2xl p-8 text-center sm:p-12"
            style={{ background: 'var(--surface)', border: '1px solid var(--line-accent)' }}
          >
            <h2 className="display-3 mb-3" style={{ color: 'var(--fg)' }}>
              Not sure which model fits?
            </h2>
            <p className="mx-auto mb-6 max-w-md text-[14px]" style={{ color: 'var(--muted)' }}>
              Tell us the problem and the constraint. We will recommend an engagement — even if it is
              smaller than the one you asked about.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button onClick={() => onSelectTab('contact')} className="btn btn-primary">
                Book a consultation <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => onSelectTab('workspace')} className="btn btn-ghost">
                Ask the AI Workspace
              </button>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};
