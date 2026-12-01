import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/**
 * Appears once the visitor is a viewport deep, so it never competes with the
 * hero. Sits above the floating chatbot launcher on small screens.
 */
export const BackToTop: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.9);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="fixed bottom-6 left-4 z-40 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full transition-all duration-300 sm:left-6"
      style={{
        background: 'var(--surface-2)',
        border: '1px solid var(--line-strong)',
        color: 'var(--fg-soft)',
        boxShadow: 'var(--shadow-md)',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(12px)',
        pointerEvents: visible ? 'auto' : 'none',
      }}
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
};
