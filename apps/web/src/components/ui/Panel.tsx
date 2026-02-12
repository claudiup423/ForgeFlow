'use client';

import { type HTMLAttributes, forwardRef } from 'react';
import { cn } from '@/lib/cn';

interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  glass?: boolean;
  noPadding?: boolean;
}

export const Panel = forwardRef<HTMLDivElement, PanelProps>(
  ({ glass = false, noPadding = false, className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'rounded border border-border shadow-panel',
          glass
            ? 'bg-panel/80 backdrop-blur-md'
            : 'bg-panel',
          !noPadding && 'p-4',
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);

Panel.displayName = 'Panel';
