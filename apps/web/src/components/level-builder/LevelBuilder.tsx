'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useStore } from '@/store';
import { EditorLayout } from '@/components/layout';
import { Canvas2D } from './Canvas2D';
import { LeftToolbar } from './LeftToolbar';
import { RightSidebar } from './RightSidebar';
import { BiomeCanvas, BiomeToolbar, BiomeSettings } from './BiomeEditor';
import { ValidationPanel } from './ValidationPanel';
import { ExportPanel } from './ExportPanel';
import { KeyboardShortcutsPanel } from './KeyboardShortcutsPanel';
import { Minimap } from './Minimap';
import { FileToolbar } from './FileToolbar';
import { useAutosave } from '@/lib/useAutosave';
import type { EditorStep } from '@forgeflow/schemas';

// Dynamically import 3D preview to avoid SSR issues with Three.js
const Preview3D = dynamic(
  () => import('./Preview3D').then((mod) => ({ default: mod.Preview3D })),
  {
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-full">
        <div className="animate-pulse text-textMuted text-sm">Loading 3D Preview...</div>
      </div>
    ),
  },
);

const PreviewToolbar = dynamic(
  () => import('./PreviewToolbar').then((mod) => ({ default: mod.PreviewToolbar })),
  { ssr: false },
);

// ---------------------------------------------------------------------------
// Step configurations
// ---------------------------------------------------------------------------

interface StepConfig {
  leftSidebar: React.ReactNode;
  canvas: React.ReactNode;
  rightSidebar: React.ReactNode;
  bottomBar?: React.ReactNode;
}

function useStepConfig(step: EditorStep): StepConfig {
  return useMemo(() => {
    switch (step) {
      case 'layout':
        return {
          leftSidebar: <LeftToolbar />,
          canvas: <><Canvas2D /><Minimap /></>,
          rightSidebar: <RightSidebar />,
        };

      case 'biomes':
        return {
          leftSidebar: <BiomeToolbar />,
          canvas: <BiomeCanvas />,
          rightSidebar: <BiomeSettings />,
        };

      case '3d-preview':
        return {
          leftSidebar: <PreviewToolbar />,
          canvas: <Preview3D />,
          rightSidebar: <RightSidebar />,
        };

      case 'validate':
        return {
          leftSidebar: <LeftToolbar />,
          canvas: <><Canvas2D /><Minimap /></>,
          rightSidebar: <ValidationPanel />,
        };

      case 'export':
        return {
          leftSidebar: <div />,
          canvas: <ExportPanel />,
          rightSidebar: <div />,
        };

      default:
        return {
          leftSidebar: <LeftToolbar />,
          canvas: <Canvas2D />,
          rightSidebar: <RightSidebar />,
        };
    }
  }, [step]);
}

// ---------------------------------------------------------------------------
// LevelBuilder
// ---------------------------------------------------------------------------

export function LevelBuilder() {
  const currentStep = useStore((s) => s.currentStep);
  const config = useStepConfig(currentStep);
  const { status: saveStatus } = useAutosave();

  return (
    <>
      <EditorLayout
        fileToolbar={<FileToolbar saveStatus={saveStatus} />}
        leftSidebar={config.leftSidebar}
        canvas={config.canvas}
        rightSidebar={config.rightSidebar}
        bottomBar={config.bottomBar}
      />
      <KeyboardShortcutsPanel />
    </>
  );
}
