import React, { useState } from 'react';
import { Plus } from 'lucide-react';

export interface AccordionItem {
  question: string;
  answer: string;
}

interface AccordionProps {
  items: AccordionItem[];
  /** Index of the row open on first paint. Pass -1 for all closed. */
  defaultOpen?: number;
}

/**
 * Single-open disclosure list. Uses a button + region pair so screen readers
 * announce the expanded state, and animates height via grid-template-rows so
 * no fixed height has to be measured in JS.
 */
export const Accordion: React.FC<AccordionProps> = ({ items, defaultOpen = 0 }) => {
  const [open, setOpen] = useState<number>(defaultOpen);

  return (
    <div className="divide-y" style={{ borderColor: 'var(--line)' }}>
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.question} style={{ borderColor: 'var(--line)' }}>
            <h3>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? -1 : i)}
                aria-expanded={isOpen}
                aria-controls={`faq-panel-${i}`}
                className="flex w-full cursor-pointer items-start justify-between gap-4 py-4 text-left"
              >
                <span
                  className="text-[14px] font-medium leading-snug sm:text-[15px]"
                  style={{ color: isOpen ? 'var(--fg)' : 'var(--fg-soft)' }}
                >
                  {item.question}
                </span>
                <Plus
                  className="mt-0.5 h-4 w-4 shrink-0 transition-transform duration-300"
                  style={{
                    color: isOpen ? 'var(--accent-2)' : 'var(--muted)',
                    transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                  }}
                />
              </button>
            </h3>
            <div
              id={`faq-panel-${i}`}
              role="region"
              className="grid transition-all duration-300"
              style={{
                gridTemplateRows: isOpen ? '1fr' : '0fr',
                opacity: isOpen ? 1 : 0,
              }}
            >
              <div className="overflow-hidden">
                <p
                  className="pb-4 pr-8 text-[13.5px] leading-relaxed"
                  style={{ color: 'var(--muted)' }}
                >
                  {item.answer}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
