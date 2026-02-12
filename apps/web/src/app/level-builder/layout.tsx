import type { ReactNode } from 'react';

export default function LevelBuilderLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-background">
      {children}
    </div>
  );
}
