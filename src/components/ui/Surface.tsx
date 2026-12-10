import type { HTMLAttributes, ReactNode } from 'react';

type SurfaceVariant = 'card' | 'panel' | 'raised';

interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  variant?: SurfaceVariant;
  interactive?: boolean;
}

const variants: Record<SurfaceVariant, string> = {
  card: 'card',
  panel: 'panel',
  raised: 'surface-raised',
};

export function Surface({
  children,
  variant = 'card',
  interactive = false,
  className = '',
  ...props
}: SurfaceProps) {
  return (
    <div
      className={`${variants[variant]} ${interactive ? 'card-interactiva' : ''} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
