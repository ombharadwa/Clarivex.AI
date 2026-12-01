import React, { useState, useEffect, useRef } from 'react';
import { PageTab } from '../types';
import { Reveal } from '../components/Reveal';
import { SectionHeading } from '../components/SectionHeading';
import { Accordion } from '../components/Accordion';
import { AI_SERVICES, SOFTWARE_SOLUTIONS } from '../data/services';
import { streamChat } from '../utils/chatStream';
import {
  ArrowRight,
  Bot,
  Zap,
  TrendingUp,
  Sparkles,
  Cpu,
  Layers,
  ShieldCheck,
  Send,
  Building2,
  FileText,
  Globe,
  Cloud,
  Smartphone,
  Check,
  Terminal,
  Gauge,
  Lock,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface HomeViewProps {
  onSelectTab: (tab: PageTab) => void;
}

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

const HOME_SERVICES = [...AI_SERVICES.slice(0, 4), ...SOFTWARE_SOLUTIONS.slice(0, 2)];

const METRICS = [
  { value: '10+', label: 'Projects delivered' },
  { value: '7', label: 'Industries served' },
  { value: '4', label: 'AI products' },
  { value: '98.7%', label: 'Answer accuracy' },
];

const PROCESS = [
  { num: '01', title: 'Discovery', desc: 'Requirements, constraints and success criteria in writing.' },
  { num: '02', title: 'Architecture', desc: 'Model choice, data flow and the deployment target.' },
  { num: '03', title: 'Prototype', desc: 'The riskiest slice built first, in front of real users.' },
  { num: '04', title: 'Build', desc: 'Two-week sprints with a demo at the end of each one.' },
  { num: '05', title: 'Harden', desc: 'Evaluation, load testing and security review.' },
  { num: '06', title: 'Launch', desc: 'Production rollout with monitoring and rollback.' },
  { num: '07', title: 'Operate', desc: 'Ongoing tuning, cost control and feature work.' },
];

const WHY_US: { title: string; desc: string; icon: LucideIcon }[] = [
  {
    title: 'AI-native, not bolted on',
    desc: 'The model is part of the architecture from the first diagram, not a feature added at the end.',
    icon: Zap,
  },
  {
    title: 'Built to scale',
    desc: 'Load-tested pipelines and cost ceilings designed for ten times your current volume.',
    icon: TrendingUp,
  },
  {
    title: 'Two-week increments',
    desc: 'Working software every sprint. No six-month silence followed by a reveal.',
    icon: Gauge,
  },
  {
    title: 'Security by default',
    desc: 'Private model hosting, data residency options and a written threat model per system.',
    icon: Lock,
  },
  {
    title: 'Cross-industry depth',
    desc: 'Seven verticals of prior work, so we start from patterns instead of a blank page.',
    icon: Building2,
  },
  {
    title: 'You own everything',
    desc: 'Code in your repository, models on your infrastructure, documentation as we go.',
    icon: Users,
  },
];

const MARQUEE = [
  'Healthcare',
  'Finance & Banking',
  'Government',
  'Retail & E-Commerce',
  'Education',
  'Manufacturing',
  'Logistics',
];

const FAQ = [
  {
    question: 'What can the AI Workspace actually do?',
    answer:
      'It answers general questions, explains code, drafts documents and reasons over files you attach. It runs on Clarivex.ai with a hosted model behind it for broad world knowledge, so it is not limited to questions about this company.',
  },
  {
    question: 'How long does a first project take?',
    answer:
      'A scoped sprint is four weeks and produces working software. A production system with integrations, evaluation and monitoring typically takes eight to twelve weeks.',
  },
  {
    question: 'Do you replace our existing team?',
    answer:
      'No. We embed alongside your engineers, work in your repository and write documentation as we go so ownership transfers cleanly.',
  },
  {
    question: 'Where does our data go?',
    answer:
      'Wherever you require. We can run entirely inside your cloud account, use a private deployment of Clarivex.ai, or route to a hosted provider under a data processing agreement.',
  },
];

const DEMO_SUGGESTIONS = [
  'What services do you offer?',
  'How does your process work?',
  'Which industries do you serve?',
];

export const HomeView: React.FC<HomeViewProps> = ({ onSelectTab }) => {
  const [demoMsgs, setDemoMsgs] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: "Hi — I'm the Clarivex assistant. Ask me about our services, process or pricing, or anything else you're curious about.",
    },
  ]);
  const [demoInput, setDemoInput] = useState('');
  const [demoTyping, setDemoTyping] = useState(false);
  const [showDemoSugs, setShowDemoSugs] = useState(true);

  const demoScrollRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Scroll the transcript itself; scrollIntoView would move the whole page.
  useEffect(() => {
    const el = demoScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [demoMsgs, demoTyping]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
    let width = (canvas.width = canvas.parentElement?.offsetWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.offsetHeight || 600);

    const handleResize = () => {
      if (!canvas?.parentElement) return;
      width = canvas.width = canvas.parentElement.offsetWidth;
      height = canvas.height = canvas.parentElement.offsetHeight;
    };
    window.addEventListener('resize', handleResize);

    const particles = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.4 + 0.4,
      vx: (Math.random() - 0.5) * 0.32,
      vy: (Math.random() - 0.5) * 0.32,
      opacity: Math.random() * 0.35 + 0.08,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(139, 108, 255, ${p.opacity})`;
        ctx.fill();

        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;
      });
      frame = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(frame);
    };
  }, []);

  const handleDemoSend = async (textToSend?: string) => {
    const text = (textToSend || demoInput).trim();
    if (!text || demoTyping) return;

    const nextMsgs = [...demoMsgs, { role: 'user' as const, text }];
    setDemoMsgs(nextMsgs);
    setDemoInput('');
    setShowDemoSugs(false);
    setDemoTyping(true);

    try {
      setDemoMsgs(prev => [...prev, { role: 'assistant' as const, text: '' }]);

      await streamChat(
        {
          messages: nextMsgs.map(m => ({ role: m.role, content: m.text })),
          mode: 'general',
        },
        {
          onDelta: delta =>
            setDemoMsgs(prev => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === 'assistant') {
                next[next.length - 1] = { ...last, text: last.text + delta };
              }
              return next;
            }),
        }
      );
    } catch (error) {
      const detail = error instanceof Error ? error.message : '';
      setDemoMsgs(prev => {
        const next = [...prev];
        const last = next[next.length - 1];
        const failure = detail
          ? `I could not complete that request. ${detail}`
          : 'I could not reach the answer service just now. Open the AI Workspace to try again.';
        if (last?.role === 'assistant' && !last.text) {
          next[next.length - 1] = { ...last, text: failure };
          return next;
        }
        return [...next, { role: 'assistant' as const, text: failure }];
      });
    } finally {
      setDemoTyping(false);
    }
  };

  return (
    <div className="page-top">
      {/* ── HERO ── */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0">
          <div className="orb orb-violet -right-40 -top-40 h-[520px] w-[520px]" />
          <div className="orb orb-cyan -bottom-32 -left-32 h-[420px] w-[420px]" />
          <div className="grid-backdrop absolute inset-0" />
          <canvas ref={canvasRef} className="absolute inset-0" />
        </div>

        <div className="container-x relative z-10 grid grid-cols-1 items-center gap-12 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
          {/* Copy */}
          <div>
            <Reveal animation="fade-up">
              <span className="pill-badge mb-5">
                <span className="dot-live" />
                AI-driven software &amp; digital transformation
              </span>
            </Reveal>

            <Reveal animation="fade-up" delay={60}>
              <h1 className="display-1 mb-5" style={{ color: 'var(--fg)' }}>
                Enterprise software,
                <br />
                built with <span className="grad-text">intelligence</span>
              </h1>
            </Reveal>

            <Reveal animation="fade-up" delay={120}>
              <p className="lede mb-7 max-w-lg">
                Clarivex.AI designs and ships AI-powered applications, automation pipelines and
                enterprise platforms — from the first architecture diagram to production.
              </p>
            </Reveal>

            <Reveal animation="fade-up" delay={180}>
              <div className="mb-10 flex flex-wrap items-center gap-3">
                <button onClick={() => onSelectTab('contact')} className="btn btn-primary">
                  Book a consultation
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button onClick={() => onSelectTab('workspace')} className="btn btn-ghost">
                  <Sparkles className="h-4 w-4" style={{ color: 'var(--accent-2)' }} />
                  Try the AI Workspace
                </button>
              </div>
            </Reveal>

            <Reveal animation="fade-up" delay={240}>
              <dl
                className="grid grid-cols-2 gap-x-6 gap-y-5 border-t pt-6 sm:grid-cols-4"
                style={{ borderColor: 'var(--line)' }}
              >
                {METRICS.map(m => (
                  <div key={m.label}>
                    <dt className="sr-only">{m.label}</dt>
                    <dd>
                      <span className="block text-[22px] font-bold leading-none tracking-tight" style={{ color: 'var(--fg)' }}>
                        {m.value}
                      </span>
                      <span className="mt-1.5 block text-[11px] leading-tight" style={{ color: 'var(--muted)' }}>
                        {m.label}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>

          {/* Live demo card */}
          <Reveal animation="fade-up" delay={140}>
            <div className="card flex h-[460px] flex-col overflow-hidden" style={{ boxShadow: 'var(--shadow-lg)' }}>
              <div
                className="flex shrink-0 items-center justify-between border-b px-4 py-3"
                style={{ borderColor: 'var(--line)', background: 'var(--surface-2)' }}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-2))' }}
                  >
                    CX
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[12.5px] font-semibold" style={{ color: 'var(--fg)' }}>
                      Clarivex Assistant
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px]" style={{ color: 'var(--accent-3)' }}>
                      <span className="dot-live" />
                      Online
                    </div>
                  </div>
                </div>
                <span className="chip chip-cyan shrink-0">Live</span>
              </div>

              <div ref={demoScrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
                {demoMsgs.map((m, idx) => (
                  <div
                    key={idx}
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                      m.role === 'user' ? 'ml-auto' : 'mr-auto'
                    }`}
                    style={
                      m.role === 'user'
                        ? { background: 'var(--accent)', color: '#fff' }
                        : { background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--fg-soft)' }
                    }
                  >
                    {m.text || <span className="animate-caret">▍</span>}
                  </div>
                ))}
                {demoTyping && demoMsgs[demoMsgs.length - 1]?.text === '' && (
                  <div
                    className="flex w-14 items-center gap-1 rounded-xl px-3 py-2.5"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--line)' }}
                  >
                    {[0, 0.15, 0.3].map(d => (
                      <span
                        key={d}
                        className="h-1.5 w-1.5 animate-bounce rounded-full"
                        style={{ background: 'var(--accent-soft)', animationDelay: `${d}s` }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {showDemoSugs && (
                <div className="flex flex-wrap gap-1.5 border-t px-3 py-2.5" style={{ borderColor: 'var(--line)' }}>
                  {DEMO_SUGGESTIONS.map(sug => (
                    <button
                      key={sug}
                      onClick={() => handleDemoSend(sug)}
                      className="chip chip-accent cursor-pointer transition-colors hover:brightness-125"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex shrink-0 items-center gap-2 border-t p-3" style={{ borderColor: 'var(--line)' }}>
                <input
                  type="text"
                  value={demoInput}
                  onChange={e => setDemoInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleDemoSend();
                    }
                  }}
                  placeholder="Ask anything…"
                  aria-label="Ask the Clarivex assistant"
                  className="field !py-2 !text-[12.5px]"
                />
                <button
                  onClick={() => handleDemoSend()}
                  disabled={demoTyping || !demoInput.trim()}
                  aria-label="Send message"
                  className="btn btn-primary shrink-0 !p-2.5 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── INDUSTRY MARQUEE ── */}
      <div
        className="marquee-mask flex items-center gap-6 overflow-hidden border-y py-3.5"
        style={{ background: 'var(--bg-soft)', borderColor: 'var(--line)' }}
      >
        <span
          className="shrink-0 pl-5 text-[10.5px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: 'var(--faint)' }}
        >
          Industries
        </span>
        <div className="animate-trust flex gap-8 whitespace-nowrap">
          {[...MARQUEE, ...MARQUEE].map((label, idx) => (
            <span
              key={idx}
              className="flex items-center gap-2 text-[12.5px]"
              style={{ color: 'var(--muted)' }}
            >
              <span className="h-1 w-1 rounded-full" style={{ background: 'var(--faint)' }} />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* ── SERVICES ── */}
      <section className="container-x section-y">
        <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            eyebrow="What we build"
            title={<>Capabilities that <span className="grad-text">ship</span></>}
            description="Six of our ten services, chosen because they are the ones clients ask for first."
          />
          <button onClick={() => onSelectTab('services')} className="btn btn-ghost shrink-0 self-start sm:self-auto">
            All services <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HOME_SERVICES.map((svc, i) => {
            const Icon = ICONS[svc.icon] ?? Bot;
            const isAI = svc.tag === 'AI SERVICE';
            return (
              <Reveal key={svc.id} animation="fade-up" delay={i * 60}>
                <button
                  type="button"
                  onClick={() => onSelectTab('services')}
                  className="card card-hover group flex h-full w-full cursor-pointer flex-col p-6 text-left"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105"
                      style={{
                        background: isAI ? 'var(--tint-accent)' : 'var(--tint-cyan)',
                        color: isAI ? 'var(--accent-soft)' : 'var(--accent-2-soft)',
                      }}
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className={isAI ? 'chip chip-accent' : 'chip chip-cyan'}>
                      {isAI ? 'AI' : 'Software'}
                    </span>
                  </div>

                  <h3 className="mb-1.5 text-[15px] font-semibold" style={{ color: 'var(--fg)' }}>
                    {svc.name}
                  </h3>
                  <p className="flex-1 text-[12.5px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {svc.desc}
                  </p>

                  <span
                    className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium transition-transform duration-300 group-hover:translate-x-0.5"
                    style={{ color: 'var(--accent-2)' }}
                  >
                    View details <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ── PROCESS ── */}
      <section className="border-y" style={{ background: 'var(--bg-soft)', borderColor: 'var(--line)' }}>
        <div className="container-x section-y">
          <SectionHeading
            eyebrow="How we work"
            title={<>Seven steps, <span className="grad-text">no surprises</span></>}
            description="Every engagement follows the same path. You always know which step you are on and what comes next."
          />

          <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {PROCESS.map((step, idx) => (
              <Reveal key={step.num} animation="fade-up" delay={idx * 45}>
                <div className="card-flat h-full p-5">
                  <div className="mb-3 flex items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold"
                      style={{ background: 'var(--tint-accent)', color: 'var(--accent-soft)' }}
                    >
                      {step.num}
                    </span>
                    <h3 className="text-[13.5px] font-semibold" style={{ color: 'var(--fg)' }}>
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-[12px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {step.desc}
                  </p>
                </div>
              </Reveal>
            ))}

            <Reveal animation="fade-up" delay={315}>
              <button
                onClick={() => onSelectTab('contact')}
                className="card-flat flex h-full w-full cursor-pointer flex-col justify-center p-5 text-left"
                style={{ borderColor: 'var(--line-accent)', background: 'var(--tint-accent)' }}
              >
                <span className="mb-1.5 flex items-center gap-1.5 text-[13.5px] font-semibold" style={{ color: 'var(--accent-soft)' }}>
                  Start step 01 <ArrowRight className="h-3.5 w-3.5" />
                </span>
                <span className="text-[12px] leading-relaxed" style={{ color: 'var(--fg-soft)' }}>
                  Book a discovery call and we will scope the first sprint.
                </span>
              </button>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── WHY US ── */}
      <section className="container-x section-y">
        <SectionHeading
          eyebrow="Why Clarivex"
          title={<>What makes us <span className="grad-text">different</span></>}
          description="Six things that show up in every project we run, not just in the pitch deck."
        />

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_US.map((why, i) => {
            const Icon = why.icon;
            return (
              <Reveal key={why.title} animation="fade-up" delay={i * 55}>
                <div className="card card-hover h-full p-6">
                  <span
                    className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--accent-soft)' }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="mb-1.5 text-[14.5px] font-semibold" style={{ color: 'var(--fg)' }}>
                    {why.title}
                  </h3>
                  <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                    {why.desc}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="border-y" style={{ background: 'var(--bg-soft)', borderColor: 'var(--line)' }}>
        <div className="container-x section-y">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <SectionHeading
                eyebrow="FAQ"
                title={<>Common <span className="grad-text">questions</span></>}
                description="If yours is not here, the assistant in the corner will answer it."
              />
              <button onClick={() => onSelectTab('pricing')} className="btn btn-ghost mt-6">
                See engagement models <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <div className="lg:col-span-8">
              <Reveal animation="fade-up">
                <Accordion items={FAQ} />
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="container-x section-y">
        <Reveal animation="scale">
          <div
            className="relative overflow-hidden rounded-2xl p-8 text-center sm:p-14"
            style={{ background: 'var(--surface)', border: '1px solid var(--line-accent)' }}
          >
            <div className="pointer-events-none absolute inset-0">
              <div className="orb orb-violet -right-24 -top-24 h-[320px] w-[320px]" />
            </div>
            <div className="relative z-10">
              <h2 className="display-2 mb-3" style={{ color: 'var(--fg)' }}>
                Ready to build something <span className="grad-text">intelligent</span>?
              </h2>
              <p className="mx-auto mb-7 max-w-md text-[14px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                Book a free consultation. We will scope your first production system and tell you
                honestly whether it is worth building.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button onClick={() => onSelectTab('contact')} className="btn btn-primary">
                  Book a consultation <ArrowRight className="h-4 w-4" />
                </button>
                <button onClick={() => onSelectTab('workspace')} className="btn btn-ghost">
                  <Terminal className="h-4 w-4" />
                  Open the AI Workspace
                </button>
              </div>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px]" style={{ color: 'var(--faint)' }}>
                {['No obligation', 'Written scope in 48 hours', 'You own the code'].map(item => (
                  <span key={item} className="flex items-center gap-1.5">
                    <Check className="h-3 w-3" style={{ color: 'var(--accent-3)' }} />
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
};
