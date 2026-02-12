import dynamic from 'next/dynamic';

const LevelBuilder = dynamic(
  () => import('@/components/level-builder/LevelBuilder').then((mod) => ({ default: mod.LevelBuilder })),
  {
    ssr: false,
    loading: () => (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="animate-pulse text-textMuted text-sm">Loading Editor...</div>
      </div>
    ),
  },
);

export default function LevelBuilderPage() {
  return <LevelBuilder />;
}
