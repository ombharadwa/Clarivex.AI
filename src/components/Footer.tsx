import React from 'react';
import { PageTab } from '../types';
import { ArrowUpRight, Mail, MapPin } from 'lucide-react';

interface FooterProps {
  onSelectTab: (tab: PageTab) => void;
}

const COMPANY: { tab: PageTab; label: string }[] = [
  { tab: 'home', label: 'Home' },
  { tab: 'about', label: 'About' },
  { tab: 'careers', label: 'Careers' },
  { tab: 'contact', label: 'Contact' },
];

const CAPABILITIES = ['AI Chatbots', 'AI Automation', 'AI Agents', 'Enterprise Software', 'SaaS Platforms'];

const INDUSTRIES = ['Healthcare', 'Finance & Banking', 'Retail & E-Commerce', 'Manufacturing'];

export const Footer: React.FC<FooterProps> = ({ onSelectTab }) => {
  const handleNav = (tab: PageTab) => {
    onSelectTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const linkClass =
    'cursor-pointer text-left text-[13px] transition-colors hover:text-[color:var(--fg)]';

  return (
    <footer style={{ background: 'var(--bg-soft)', borderTop: '1px solid var(--line)' }}>
      <div className="container-x py-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:grid-cols-12">
          {/* Brand */}
          <div className="col-span-2 md:col-span-4 lg:col-span-5">
            <div className="mb-4 flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg"
                style={{ background: 'var(--tint-accent)', border: '1px solid var(--line-accent)' }}
              >
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                  <defs>
                    <linearGradient id="footerGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="var(--accent-soft)" />
                      <stop offset="100%" stopColor="var(--accent-2)" />
                    </linearGradient>
                  </defs>
                  <line x1="5" y1="5" x2="19" y2="19" stroke="url(#footerGrad)" strokeWidth="2.5" strokeLinecap="round" />
                  <line x1="19" y1="5" x2="5" y2="19" stroke="url(#footerGrad)" strokeWidth="2.5" strokeLinecap="round" />
                  <circle cx="12" cy="12" r="2.6" fill="url(#footerGrad)" />
                </svg>
              </span>
              <span className="text-[15px] font-bold tracking-tight" style={{ color: 'var(--fg)' }}>
                Clarivex<span style={{ color: 'var(--accent-soft)' }}>.AI</span>
              </span>
            </div>

            <p className="mb-5 max-w-sm text-[13px] leading-relaxed" style={{ color: 'var(--muted)' }}>
              AI-driven software and digital transformation. We build intelligent enterprise
              applications, automation workflows, and software platforms for modern businesses.
            </p>

            <div className="mb-5 flex flex-col gap-2 text-[12.5px]" style={{ color: 'var(--muted)' }}>
              <span className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--faint)' }} />
                Ahmedabad, Gujarat, India
              </span>
              <a
                href="mailto:hello@clarivex.ai"
                className="flex items-center gap-2 break-all transition-colors hover:text-[color:var(--fg)]"
              >
                <Mail className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--faint)' }} />
                hello@clarivex.ai
              </a>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="https://www.linkedin.com/company/clarivex-ai/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--line)',
                  color: 'var(--muted)',
                }}
                aria-label="Clarivex.AI on LinkedIn"
              >
                <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z" />
                  <circle cx="4" cy="4" r="2" />
                </svg>
              </a>
              <button
                onClick={() => handleNav('workspace')}
                className="flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors"
                style={{
                  background: 'var(--tint-accent)',
                  border: '1px solid var(--line-accent)',
                  color: 'var(--accent-soft)',
                }}
              >
                Try the AI Workspace
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Company */}
          <div className="lg:col-span-2">
            <h4 className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--fg)' }}>
              Company
            </h4>
            <ul className="space-y-2.5">
              {COMPANY.map(l => (
                <li key={l.tab}>
                  <button onClick={() => handleNav(l.tab)} className={linkClass} style={{ color: 'var(--muted)' }}>
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Capabilities */}
          <div className="lg:col-span-2">
            <h4 className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--fg)' }}>
              Capabilities
            </h4>
            <ul className="space-y-2.5">
              {CAPABILITIES.map(s => (
                <li key={s}>
                  <button onClick={() => handleNav('services')} className={linkClass} style={{ color: 'var(--muted)' }}>
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Industries */}
          <div className="lg:col-span-3">
            <h4 className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--fg)' }}>
              Industries
            </h4>
            <ul className="space-y-2.5">
              {INDUSTRIES.map(i => (
                <li key={i}>
                  <button onClick={() => handleNav('industries')} className={linkClass} style={{ color: 'var(--muted)' }}>
                    {i}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--line-soft)' }}>
        <div className="container-x flex flex-col items-center justify-between gap-2 py-4 text-[12px] sm:flex-row">
          <span style={{ color: 'var(--faint)' }}>© 2026 Clarivex.AI. All rights reserved.</span>
          <span className="text-[10.5px] font-semibold tracking-[0.18em]" style={{ color: 'var(--faint)' }}>
            CLARITY · INTELLIGENCE · IMPACT
          </span>
        </div>
      </div>
    </footer>
  );
};
