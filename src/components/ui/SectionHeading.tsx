import type { ReactNode } from 'react';

interface SectionHeadingProps {
  title: string;
  description?: ReactNode;
  eyebrow?: string;
  action?: ReactNode;
}

export function SectionHeading({
  title,
  description,
  eyebrow,
  action,
}: SectionHeadingProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className={eyebrow ? 'mt-2' : undefined}>{title}</h2>
        {description && <div className="section-copy">{description}</div>}
      </div>
      {action}
    </div>
  );
}
