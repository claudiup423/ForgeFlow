'use client';

import type { SaveStatus } from '@/lib/useAutosave';

interface SaveIndicatorProps {
  status: SaveStatus;
}

const STATUS_CONFIG: Record<SaveStatus, { label: string; color: string }> = {
  idle: { label: '', color: '' },
  saving: { label: 'Saving...', color: 'text-yellow-400' },
  saved: { label: 'Saved', color: 'text-green-400' },
  error: { label: 'Save failed', color: 'text-red-400' },
};

export function SaveIndicator({ status }: SaveIndicatorProps) {
  if (status === 'idle') return null;

  const { label, color } = STATUS_CONFIG[status];

  return (
    <div className={`flex items-center gap-1.5 text-xs ${color} px-2 py-1`}>
      {status === 'saving' && (
        <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {status === 'saved' && (
        <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
        </svg>
      )}
      {status === 'error' && (
        <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
        </svg>
      )}
      <span>{label}</span>
    </div>
  );
}
