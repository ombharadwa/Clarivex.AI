import React, { useState } from 'react';
import { PageTab } from '../types';
import { Reveal } from '../components/Reveal';
import { MapPin, Mail, CheckCircle2, ArrowRight, Zap, Clock } from 'lucide-react';

interface ContactViewProps {
  onSelectTab: (tab: PageTab) => void;
}

const EMPTY_FORM = {
  name: '',
  company: '',
  industry: '',
  projectType: '',
  budget: '',
  timeline: '',
  message: '',
};

const INDUSTRIES = [
  'Healthcare',
  'Finance & Banking',
  'Government',
  'Retail & E-Commerce',
  'Education',
  'Manufacturing',
  'Logistics',
  'Other',
];

const PROJECT_TYPES = [
  'AI Chatbot',
  'AI Automation',
  'AI Agents',
  'Predictive Analytics',
  'Generative AI',
  'NLP Solutions',
  'Custom Enterprise Software',
  'SaaS Platform',
  'Mobile Application',
  'Digital Transformation',
  'Other',
];

const BUDGETS = ['Under ₹5L', '₹5L – ₹15L', '₹15L – ₹50L', '₹50L+'];
const TIMELINES = ['ASAP (< 1 month)', '1–3 months', '3–6 months', '6+ months'];

const CHANNELS = [
  {
    label: 'Email',
    value: 'hello@clarivex.ai',
    href: 'mailto:hello@clarivex.ai',
    icon: Mail,
  },
  {
    label: 'Location',
    value: 'Ahmedabad, Gujarat, India',
    href: null,
    icon: MapPin,
  },
  {
    label: 'LinkedIn',
    value: 'linkedin.com/company/clarivex-ai',
    href: 'https://www.linkedin.com/company/clarivex-ai/',
    icon: null,
  },
];

export const ContactView: React.FC<ContactViewProps> = ({ onSelectTab }) => {
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const set = (key: keyof typeof EMPTY_FORM) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => setFormData(prev => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.company.trim()) {
      setErrorMsg('Please provide your name and company.');
      return;
    }
    setErrorMsg('');
    setSubmitted(true);
  };

  return (
    <div className="page-top">
      <section className="section">
        <div className="container">
          <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
            {/* Left: intro + channels */}
            <div>
              <Reveal>
                <span className="eyebrow">Get in touch</span>
                <h1 className="display-1 mt-5 text-balance">
                  Tell us what is <span className="grad-text">actually breaking</span>.
                </h1>
                <p className="lede mt-6">
                  A 30-minute call with an engineer, not a salesperson. We will tell you honestly whether
                  we are the right team for the problem.
                </p>
              </Reveal>

              <Reveal delay={100}>
                <ul className="mt-10 space-y-3">
                  {CHANNELS.map(channel => {
                    const Icon = channel.icon;
                    const content = (
                      <>
                        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[var(--radius)] bg-[var(--tint-accent)] text-[var(--accent-soft)]">
                          {Icon ? (
                            <Icon className="h-4.5 w-4.5" />
                          ) : (
                            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z" />
                              <circle cx="4" cy="4" r="2" />
                            </svg>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--text-dim)]">{channel.label}</p>
                          <p className="mt-0.5 break-anywhere text-sm font-medium text-[var(--text)]">{channel.value}</p>
                        </div>
                      </>
                    );

                    return (
                      <li key={channel.label}>
                        {channel.href ? (
                          <a
                            href={channel.href}
                            target={channel.href.startsWith('http') ? '_blank' : undefined}
                            rel={channel.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                            className="card-flat flex items-center gap-4 p-4"
                          >
                            {content}
                          </a>
                        ) : (
                          <div className="card-flat flex items-center gap-4 p-4">{content}</div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Reveal>

              <Reveal delay={160}>
                <div className="mt-6 rounded-[var(--radius-lg)] border border-[var(--line-accent)] bg-[var(--tint-accent)] p-5">
                  <p className="flex items-center gap-2 text-sm font-semibold text-[var(--text)]">
                    <Zap className="h-4 w-4 text-[var(--accent-2)]" /> Response within 24 business hours
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                    Every enquiry is read by an engineer. If we cannot help, we will say so and point you
                    somewhere better.
                  </p>
                </div>
              </Reveal>

              <Reveal delay={200}>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button type="button" className="btn btn-ghost" onClick={() => onSelectTab('workspace')}>
                    Try the AI Workspace
                  </button>
                  <button type="button" className="btn btn-quiet" onClick={() => onSelectTab('pricing')}>
                    See pricing
                  </button>
                </div>
              </Reveal>
            </div>

            {/* Right: form */}
            <Reveal delay={80}>
              <div className="card card-pad-lg">
                {submitted ? (
                  <div className="py-14 text-center">
                    <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border border-[rgba(61,220,151,0.32)] bg-[var(--tint-mint)] text-[var(--accent-3)]">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <h2 className="display-3 mt-6">Request received</h2>
                    <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-[var(--text-muted)]">
                      Thank you, <span className="font-semibold text-[var(--text)]">{formData.name}</span>. Our
                      engineering team will reach out within 24 hours to schedule your session.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setFormData(EMPTY_FORM);
                      }}
                      className="btn btn-ghost mt-8"
                    >
                      Submit another request
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <h2 className="display-3">Book a consultation</h2>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-[var(--text-dim)]">
                        <Clock className="h-3.5 w-3.5" /> Takes about two minutes
                      </p>
                    </div>

                    {errorMsg && <div className="field-error">{errorMsg}</div>}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="field-label" htmlFor="contact-name">Full name *</label>
                        <input
                          id="contact-name"
                          type="text"
                          required
                          placeholder="Your name"
                          value={formData.name}
                          onChange={set('name')}
                          className="field"
                        />
                      </div>
                      <div>
                        <label className="field-label" htmlFor="contact-company">Company *</label>
                        <input
                          id="contact-company"
                          type="text"
                          required
                          placeholder="Company name"
                          value={formData.company}
                          onChange={set('company')}
                          className="field"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="field-label" htmlFor="contact-industry">Industry</label>
                        <select id="contact-industry" value={formData.industry} onChange={set('industry')} className="field">
                          <option value="">Select industry…</option>
                          {INDUSTRIES.map(i => (
                            <option key={i} value={i}>{i}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="field-label" htmlFor="contact-project">Project type</label>
                        <select id="contact-project" value={formData.projectType} onChange={set('projectType')} className="field">
                          <option value="">What are you building?</option>
                          {PROJECT_TYPES.map(p => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="field-label" htmlFor="contact-budget">Estimated budget</label>
                        <select id="contact-budget" value={formData.budget} onChange={set('budget')} className="field">
                          <option value="">Select range…</option>
                          {BUDGETS.map(b => (
                            <option key={b} value={b}>{b}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="field-label" htmlFor="contact-timeline">Timeline</label>
                        <select id="contact-timeline" value={formData.timeline} onChange={set('timeline')} className="field">
                          <option value="">Expected timeline…</option>
                          {TIMELINES.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="field-label" htmlFor="contact-message">Requirements</label>
                      <textarea
                        id="contact-message"
                        rows={4}
                        placeholder="Describe your goals, existing stack, or the specific AI requirement…"
                        value={formData.message}
                        onChange={set('message')}
                        className="field"
                      />
                    </div>

                    <button type="submit" className="btn btn-primary w-full !py-3">
                      Book free consultation <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="text-center text-xs text-[var(--text-dim)]">
                      No newsletter, no drip sequence. One reply from a human.
                    </p>
                  </form>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    </div>
  );
};
