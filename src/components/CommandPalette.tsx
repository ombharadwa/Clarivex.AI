import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PageTab } from '../types';
import {
  Search,
  Home,
  Info,
  Layers,
  Factory,
  Tag,
  Briefcase,
  Mail,
  Sparkles,
  ArrowRight,
  CornerDownLeft,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTab: (tab: PageTab) => void;
}

interface Command {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  tab: PageTab;
  keywords: string;
}

const COMMANDS: Command[] = [
  { id: 'home', label: 'Home', hint: 'Overview and live AI demo', icon: Home, tab: 'home', keywords: 'home start landing overview' },
  { id: 'about', label: 'About', hint: 'Company, values and founder', icon: Info, tab: 'about', keywords: 'about company story team founder values' },
  { id: 'services', label: 'Services', hint: 'Ten AI and software capabilities', icon: Layers, tab: 'services', keywords: 'services ai software capabilities stack pricing' },
  { id: 'industries', label: 'Industries', hint: 'Seven domains we build for', icon: Factory, tab: 'industries', keywords: 'industries healthcare finance retail manufacturing logistics' },
  { id: 'pricing', label: 'Pricing', hint: 'Plans, comparison and FAQ', icon: Tag, tab: 'pricing', keywords: 'pricing plans cost budget engagement models rates' },
  { id: 'careers', label: 'Careers', hint: 'Open roles and how to apply', icon: Briefcase, tab: 'careers', keywords: 'careers jobs hiring roles apply' },
  { id: 'contact', label: 'Contact', hint: 'Book a consultation', icon: Mail, tab: 'contact', keywords: 'contact email consultation book demo talk' },
  { id: 'workspace', label: 'AI Workspace', hint: 'Chat with Clarivex.ai', icon: Sparkles, tab: 'workspace', keywords: 'workspace chat ai assistant ask clarivex' },
];

/**
 * A keyboard-first jump menu. Opens with Cmd/Ctrl+K from anywhere, filters as
 * you type, and navigates with the arrow keys so the whole site is reachable
 * without the mouse.
 */
export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onSelectTab }) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COMMANDS;
    // Rank by where the match lands: a label hit beats a hint hit, which beats
    // a keyword hit. Without this, "pricing" surfaces Services (which lists
    // "pricing" as a keyword) above the actual Pricing page.
    const scored = COMMANDS.map(c => {
      const label = c.label.toLowerCase();
      let score = -1;
      if (label === q) score = 0;
      else if (label.startsWith(q)) score = 1;
      else if (label.includes(q)) score = 2;
      else if (c.hint.toLowerCase().includes(q)) score = 3;
      else if (c.keywords.includes(q)) score = 4;
      return { c, score };
    }).filter(x => x.score >= 0);
    scored.sort((a, b) => a.score - b.score);
    return scored.map(x => x.c);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    // Focus after the dialog paints, otherwise the browser drops the focus.
    const id = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => window.clearTimeout(id);
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex(i => (results.length ? (i + 1) % results.length : 0));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(i => (results.length ? (i - 1 + results.length) % results.length : 0));
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const target = results[activeIndex];
        if (target) {
          onSelectTab(target.tab);
          onClose();
        }
      }
    };

    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, results, activeIndex, onClose, onSelectTab]);

  // Keep the highlighted row inside the scroll viewport.
  useEffect(() => {
    const list = listRef.current;
    const row = list?.children[activeIndex] as HTMLElement | undefined;
    row?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[140] flex items-start justify-center px-4 pt-[12vh]"
      style={{ background: 'rgba(4, 6, 12, 0.6)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl"
        style={{
          background: 'var(--elevated)',
          border: '1px solid var(--line-strong)',
          boxShadow: 'var(--shadow-lg)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-2.5 border-b px-4 py-3"
          style={{ borderColor: 'var(--line)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--muted)' }} />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Jump to a page…"
            aria-label="Search pages"
            className="w-full border-0 bg-transparent text-sm outline-none"
            style={{ color: 'var(--fg)' }}
          />
          <kbd
            className="hidden shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold sm:block"
            style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--faint)' }}
          >
            ESC
          </kbd>
        </div>

        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-1.5" role="listbox" aria-label="Pages">
          {results.length === 0 && (
            <div className="px-3 py-8 text-center text-[13px]" style={{ color: 'var(--muted)' }}>
              No page matches “{query}”.
            </div>
          )}

          {results.map((cmd, i) => {
            const Icon = cmd.icon;
            const isActive = i === activeIndex;
            return (
              <button
                key={cmd.id}
                role="option"
                aria-selected={isActive}
                onMouseEnter={() => setActiveIndex(i)}
                onClick={() => {
                  onSelectTab(cmd.tab);
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors"
                style={{
                  background: isActive ? 'var(--tint-accent)' : 'transparent',
                  color: isActive ? 'var(--fg)' : 'var(--fg-soft)',
                }}
              >
                <Icon
                  className="h-4 w-4 shrink-0"
                  style={{ color: isActive ? 'var(--accent-soft)' : 'var(--muted)' }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium">{cmd.label}</span>
                  <span className="block truncate text-[11px]" style={{ color: 'var(--faint)' }}>
                    {cmd.hint}
                  </span>
                </span>
                {isActive && <CornerDownLeft className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--faint)' }} />}
              </button>
            );
          })}
        </div>

        <div
          className="flex items-center justify-between border-t px-4 py-2 text-[11px]"
          style={{ borderColor: 'var(--line)', color: 'var(--faint)' }}
        >
          <span className="flex items-center gap-3">
            <span>↑↓ navigate</span>
            <span>↵ open</span>
          </span>
          <span className="flex items-center gap-1">
            <ArrowRight className="h-3 w-3" /> Clarivex.AI
          </span>
        </div>
      </div>
    </div>
  );
};
