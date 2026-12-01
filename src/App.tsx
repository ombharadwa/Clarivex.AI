import React, { useState, useEffect, useCallback } from 'react';
import { PageTab } from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FloatingChatbot } from './components/FloatingChatbot';
import { CommandPalette } from './components/CommandPalette';
import { ScrollProgress } from './components/ScrollProgress';
import { BackToTop } from './components/BackToTop';
import { HomeView } from './views/HomeView';
import { AboutView } from './views/AboutView';
import { ServicesView } from './views/ServicesView';
import { IndustriesView } from './views/IndustriesView';
import { CareersView } from './views/CareersView';
import { ContactView } from './views/ContactView';
import { PricingView } from './views/PricingView';
import { WorkspaceView } from './views/WorkspaceView';
import { updateDocumentSeo } from './utils/seo';

const VALID_TABS: PageTab[] = [
  'home',
  'about',
  'services',
  'industries',
  'pricing',
  'careers',
  'contact',
  'workspace',
];

const readTabFromLocation = (): PageTab => {
  const hash = window.location.hash.replace('#', '') as PageTab;
  if (VALID_TABS.includes(hash)) return hash;
  if (window.location.pathname === '/ai-workspace' || window.location.pathname === '/ai-workspace.html') {
    return 'workspace';
  }
  return 'home';
};

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<PageTab>(readTabFromLocation);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const handleSelectTab = useCallback((tab: PageTab) => {
    setCurrentTab(tab);
    window.location.hash = tab === 'home' ? '' : tab;
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as PageTab;
      if (VALID_TABS.includes(hash)) setCurrentTab(hash);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // Cmd/Ctrl+K opens the palette from anywhere on the site.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(v => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    updateDocumentSeo(currentTab);
  }, [currentTab]);

  const isWorkspace = currentTab === 'workspace';

  return (
    <div className="flex min-h-screen flex-col" style={{ background: 'var(--bg)', color: 'var(--fg)' }}>
      <Navbar currentTab={currentTab} onSelectTab={handleSelectTab} onOpenPalette={() => setPaletteOpen(true)} />
      {!isWorkspace && <ScrollProgress />}

      <main className="flex-1">
        {currentTab === 'home' && <HomeView onSelectTab={handleSelectTab} />}
        {currentTab === 'about' && <AboutView onSelectTab={handleSelectTab} />}
        {currentTab === 'services' && <ServicesView onSelectTab={handleSelectTab} />}
        {currentTab === 'industries' && <IndustriesView onSelectTab={handleSelectTab} />}
        {currentTab === 'pricing' && <PricingView onSelectTab={handleSelectTab} />}
        {currentTab === 'careers' && <CareersView onSelectTab={handleSelectTab} />}
        {currentTab === 'contact' && <ContactView onSelectTab={handleSelectTab} />}
        {currentTab === 'workspace' && <WorkspaceView onSelectTab={handleSelectTab} />}
      </main>

      {!isWorkspace && <Footer onSelectTab={handleSelectTab} />}
      {!isWorkspace && <FloatingChatbot />}
      {!isWorkspace && <BackToTop />}

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onSelectTab={handleSelectTab}
      />
    </div>
  );
};

export default App;
