'use client';

import { useState, useEffect, useCallback } from 'react';
import { cn } from '@/lib/cn';

// ---------------------------------------------------------------------------
// Shortcut definitions
// ---------------------------------------------------------------------------

interface ShortcutEntry {
  keys: string;
  description: string;
  category: string;
}

const SHORTCUTS: ShortcutEntry[] = [
  // Tools
  { keys: 'V', description: 'Select tool', category: 'Tools' },
  { keys: 'Z', description: 'Zone tool', category: 'Tools' },
  { keys: 'P', description: 'POI tool', category: 'Tools' },
  { keys: 'R', description: 'Route tool', category: 'Tools' },
  { keys: 'E', description: 'Eraser tool', category: 'Tools' },

  // Edit
  { keys: 'Ctrl+Z', description: 'Undo', category: 'Edit' },
  { keys: 'Ctrl+Y', description: 'Redo', category: 'Edit' },
  { keys: 'Ctrl+C', description: 'Copy selection', category: 'Edit' },
  { keys: 'Ctrl+V', description: 'Paste', category: 'Edit' },
  { keys: 'Ctrl+D', description: 'Duplicate selection', category: 'Edit' },
  { keys: 'Delete', description: 'Delete selected entities', category: 'Edit' },

  // Navigation
  { keys: 'Space+Drag', description: 'Pan canvas', category: 'Navigation' },
  { keys: 'Scroll', description: 'Zoom in/out', category: 'Navigation' },
  { keys: 'Ctrl+0', description: 'Reset zoom', category: 'Navigation' },

  // Selection
  { keys: 'Click', description: 'Select entity', category: 'Selection' },
  { keys: 'Shift+Click', description: 'Add to selection', category: 'Selection' },
  { keys: 'Drag', description: 'Marquee select (with select tool)', category: 'Selection' },
  { keys: 'Escape', description: 'Clear selection / cancel action', category: 'Selection' },

  // Help
  { keys: '?', description: 'Toggle this shortcut legend', category: 'Help' },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function KeyboardShortcutsPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');

  const toggle = useCallback(() => setIsOpen((v) => !v), []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger when typing in inputs
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return;

      if (e.key === '?') {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [toggle]);

  if (!isOpen) return null;

  const filtered = search
    ? SHORTCUTS.filter(
        (s) =>
          s.description.toLowerCase().includes(search.toLowerCase()) ||
          s.keys.toLowerCase().includes(search.toLowerCase()) ||
          s.category.toLowerCase().includes(search.toLowerCase()),
      )
    : SHORTCUTS;

  const categories = [...new Set(filtered.map((s) => s.category))];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="bg-background border border-border rounded-lg shadow-xl w-[480px] max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h2 className="text-sm font-semibold text-text">Keyboard Shortcuts</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="text-textMuted hover:text-text text-lg leading-none"
          >
            x
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-2 border-b border-border">
          <input
            type="text"
            placeholder="Search shortcuts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
            className={cn(
              'w-full px-3 py-1.5 rounded border border-border bg-background',
              'text-xs text-text',
              'focus:outline-none focus:ring-1 focus:ring-primary/50',
            )}
          />
        </div>

        {/* Shortcuts list */}
        <div className="flex-1 overflow-y-auto px-4 py-2">
          {categories.map((category) => (
            <div key={category} className="mb-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-textMuted mb-1">
                {category}
              </div>
              <div className="space-y-1">
                {filtered
                  .filter((s) => s.category === category)
                  .map((shortcut) => (
                    <div key={shortcut.keys} className="flex items-center justify-between py-0.5">
                      <span className="text-xs text-text">{shortcut.description}</span>
                      <kbd
                        className={cn(
                          'inline-flex items-center px-1.5 py-0.5 rounded',
                          'bg-white/5 border border-border text-[10px] text-textMuted font-mono',
                        )}
                      >
                        {shortcut.keys}
                      </kbd>
                    </div>
                  ))}
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <p className="text-xs text-textMuted text-center py-4">
              No shortcuts match &quot;{search}&quot;
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-border text-[9px] text-textMuted text-center">
          Press <kbd className="px-1 bg-white/5 rounded border border-border">?</kbd> to toggle
        </div>
      </div>
    </div>
  );
}
