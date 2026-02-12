'use client';

import { type ReactNode } from 'react';
import { TopBar } from './TopBar';

interface EditorLayoutProps {
  leftSidebar: ReactNode;
  canvas: ReactNode;
  rightSidebar: ReactNode;
  bottomBar?: ReactNode;
  fileToolbar?: ReactNode;
}

export function EditorLayout({ leftSidebar, canvas, rightSidebar, bottomBar, fileToolbar }: EditorLayoutProps) {
  return (
    <div className="h-screen w-full flex flex-col bg-background overflow-hidden">
      <TopBar />
      {fileToolbar}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-20 border-r border-border bg-panel/60 flex flex-col items-center py-4 gap-2 overflow-y-auto">
          {leftSidebar}
        </aside>

        {/* Main Canvas */}
        <main className="flex-1 flex flex-col relative overflow-hidden">
          <div className="flex-1 relative overflow-hidden">{canvas}</div>
          {bottomBar}
        </main>

        {/* Right Sidebar */}
        <aside className="w-80 border-l border-border bg-panel/60 overflow-y-auto">
          {rightSidebar}
        </aside>
      </div>
    </div>
  );
}
