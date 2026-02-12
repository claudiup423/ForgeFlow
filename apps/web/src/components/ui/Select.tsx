'use client';

import { cn } from '@/lib/cn';
import { ChevronDown } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  options: SelectOption[];
  label?: string;
  onChange: (value: string) => void;
  className?: string;
}

export function Select({ value, options, label, onChange, className }: SelectProps) {
  return (
    <div className={cn('space-y-1', className)}>
      {label && (
        <label className="text-sm text-textMuted">{label}</label>
      )}
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            'w-full appearance-none rounded border border-border bg-background px-3 py-2 pr-8',
            'text-sm text-text',
            'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50',
            'transition-colors duration-200',
          )}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={16}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-textMuted pointer-events-none"
        />
      </div>
    </div>
  );
}
