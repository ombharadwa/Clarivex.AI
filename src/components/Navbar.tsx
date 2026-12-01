import React, { useEffect, useState } from 'react';
import { PageTab } from '../types';
import { useTheme } from '../context/ThemeContext';
import { Menu, X, Sun, Moon, Sparkles, ArrowRight, Search, Command } from 'lucide-react';

interface NavbarProps {
  currentTab: PageTab;
  onSelectTab: (tab: PageTab) => void;
  onOpenPalette: () => void;
}

const PRIMARY_TABS: PageTab[] = ['home', 'services', 'industries', 'pricing', 'careers', 'contact'];

const LABELS: Record<PageTab, string> = {
  home: 'Home',
  about: 'About',
  services: 'Services',
  industries: 'Industries',
  pricing: 'Pricing',
  careers: 'Careers',
  contact: 'Contact',
  workspace: 'AI Workspace',
};

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onSelectTab, onOpenPalette }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the drawer when the viewport grows past the mobile breakpoint,
  // otherwise it stays mounted and covers the desktop layout.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = () => mq.matches && setMobileMenuOpen(false);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [mobileMenuOpen]);

  const handleNav = (tab: PageTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header
        className="fixed left-0 right-0 top-0 z-50 transition-colors duration-300"
        style={{
          height: 'var(--nav-h)',
          background: scrolled || mobileMenuOpen ? 'var(--elevated)' : 'transparent',
          borderBottom: `1px solid ${scrolled || mobileMenuOpen ? 'var(--line)' : 'transparent'}`,
          backdropFilter: scrolled || mobileMenuOpen ? 'blur(16px) saturate(160%)' : 'none',
          WebkitBackdropFilter: scrolled || mobileMenuOpen ? 'blur(16px) saturate(160%)' : 'none',
        }}
      >
        <div className="container-x flex h-full items-center justify-between gap-3">
          {/* Brand */}
          <button
            onClick={() => handleNav('home')}
            className="group flex shrink-0 cursor-pointer items-center gap-2.5 focus:outline-none"
            aria-label="Clarivex.AI home"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-105"
              style={{ background: 'var(--tint-accent)', border: '1px solid var(--line-accent)' }}
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <defs>
                  <linearGradient id="navGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--accent-soft)" />
                    <stop offset="100%" stopColor="var(--accent-2)" />
                  </linearGradient>
                </defs>
                <line x1="5" y1="5" x2="19" y2="19" stroke="url(#navGrad)" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="19" y1="5" x2="5" y2="19" stroke="url(#navGrad)" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="12" cy="12" r="2.6" fill="url(#navGrad)" />
              </svg>
            </span>
            <span
              className="text-[15px] font-bold tracking-tight"
              style={{ color: 'var(--fg)' }}
            >
              Clarivex<span style={{ color: 'var(--accent-soft)' }}>.AI</span>
            </span>
          </button>

          {/* Desktop links */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {PRIMARY_TABS.map(tab => {
              const isActive = currentTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => handleNav(tab)}
                  aria-current={isActive ? 'page' : undefined}
                  className="relative cursor-pointer rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors"
                  style={{
                    color: isActive ? 'var(--fg)' : 'var(--muted)',
                    background: isActive ? 'var(--surface-2)' : 'transparent',
                  }}
                  onMouseEnter={e => {
                    if (!isActive) e.currentTarget.style.color = 'var(--fg)';
                  }}
                  onMouseLeave={e => {
                    if (!isActive) e.currentTarget.style.color = 'var(--muted)';
                  }}
                >
                  {LABELS[tab]}
                </button>
              );
            })}
          </nav>

          {/* Desktop controls */}
          <div className="hidden shrink-0 items-center gap-2 lg:flex">
            <button
              onClick={onOpenPalette}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] transition-colors"
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--line)',
                color: 'var(--muted)',
              }}
              aria-label="Search pages"
              title="Search pages (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Search</span>
              <kbd
                className="hidden items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold xl:flex"
                style={{ background: 'var(--surface-3)', color: 'var(--faint)' }}
              >
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <button
              onClick={toggleTheme}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors"
              style={{
                background: 'var(--surface-2)',
                border: '1px solid var(--line)',
                color: 'var(--muted)',
              }}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              onClick={() => handleNav('workspace')}
              className="btn btn-primary !px-3.5 !py-2 !text-[13px]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Workspace
            </button>
          </div>

          {/* Mobile controls */}
          <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
            <button
              onClick={onOpenPalette}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg"
              style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--muted)' }}
              aria-label="Search pages"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg"
              style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--muted)' }}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setMobileMenuOpen(v => !v)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg"
              style={{ color: 'var(--fg)' }}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="fixed inset-x-0 bottom-0 z-40 flex flex-col overflow-y-auto lg:hidden"
          style={{
            top: 'var(--nav-h)',
            background: 'var(--elevated)',
            borderTop: '1px solid var(--line)',
          }}
        >
          <nav className="container-x flex flex-col py-2" aria-label="Mobile">
            {(['home', 'about', 'services', 'industries', 'pricing', 'careers', 'contact'] as PageTab[]).map(tab => {
              const isActive = currentTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => handleNav(tab)}
                  className="flex cursor-pointer items-center justify-between border-b py-3.5 text-left text-[15px] transition-colors"
                  style={{
                    borderColor: 'var(--line-soft)',
                    color: isActive ? 'var(--fg)' : 'var(--muted)',
                    fontWeight: isActive ? 600 : 400,
                  }}
                >
                  {LABELS[tab]}
                  {isActive && <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'var(--accent-2)' }} />}
                </button>
              );
            })}
          </nav>

          <div className="container-x mt-auto flex flex-col gap-2.5 pb-8 pt-4">
            <button
              onClick={() => handleNav('workspace')}
              className="btn btn-primary w-full !py-3 !text-[14px]"
            >
              <Sparkles className="h-4 w-4" />
              Open AI Workspace
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => handleNav('contact')}
              className="btn btn-ghost w-full !py-3 !text-[14px]"
            >
              Book a consultation
            </button>
          </div>
        </div>
      )}
    </>
  );
};
