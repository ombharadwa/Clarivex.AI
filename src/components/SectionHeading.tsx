import React from 'react';

interface SectionHeadingProps {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: 'left' | 'center';
  className?: string;
  action?: React.ReactNode;
}

/**
 * One heading block for every section so the vertical rhythm and type scale
 * stay identical across all seven views.
 */
export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  description,
  align = 'left',
  className = '',
  action,
}) => {
  const centered = align === 'center';

  return (
    <div
      className={`${centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'} ${className}`}
    >
      {eyebrow && <span className={`eyebrow ${centered ? 'justify-center' : ''} mb-3`}>{eyebrow}</span>}
      <h2 className="display-2" style={{ color: 'var(--fg)' }}>
        {title}
      </h2>
      {description && <p className="lede mt-3">{description}</p>}
      {action && <div className={`mt-6 ${centered ? 'flex justify-center' : ''}`}>{action}</div>}
    </div>
  );
};
