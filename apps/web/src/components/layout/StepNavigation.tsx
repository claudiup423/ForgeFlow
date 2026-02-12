'use client';

import { cn } from '@/lib/cn';
import { useEditorStore } from '@/store';
import {
  Layout,
  TreePine,
  Box,
  CheckCircle,
  Download,
  ChevronRight,
} from 'lucide-react';

const STEPS = [
  { id: 'layout' as const, label: 'Layout', icon: Layout },
  { id: 'biomes' as const, label: 'Biomes', icon: TreePine },
  { id: '3d-preview' as const, label: '3D Preview', icon: Box },
  { id: 'validate' as const, label: 'Validate', icon: CheckCircle },
  { id: 'export' as const, label: 'Export', icon: Download },
] as const;

export function StepNavigation() {
  const currentStep = useEditorStore((s) => s.currentStep);
  const setStep = useEditorStore((s) => s.setStep);

  return (
    <nav className="flex items-center justify-center gap-1">
      {STEPS.map((step, index) => {
        const Icon = step.icon;
        const isActive = currentStep === step.id;
        const stepIndex = STEPS.findIndex((s) => s.id === currentStep);
        const isCompleted = index < stepIndex;

        return (
          <div key={step.id} className="flex items-center gap-1">
            <button
              onClick={() => setStep(step.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded text-sm font-medium transition-all duration-200',
                isActive && 'bg-primary/20 text-primary border border-primary/30 shadow-[inset_0_0_12px_rgba(59,130,246,0.15)]',
                isCompleted && !isActive && 'text-success',
                !isActive && !isCompleted && 'text-textMuted hover:text-text hover:bg-white/5',
              )}
            >
              {isCompleted && !isActive ? (
                <CheckCircle size={16} className="text-success" />
              ) : (
                <Icon size={16} />
              )}
              {step.label}
            </button>
            {index < STEPS.length - 1 && (
              <ChevronRight size={14} className="text-textMuted" />
            )}
          </div>
        );
      })}
    </nav>
  );
}
