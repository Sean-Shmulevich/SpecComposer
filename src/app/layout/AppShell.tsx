import { useState } from "react";
import { Outlet } from "react-router-dom";

import { useUiStore } from "../store/uiStore";
import { Button } from "../../shared/ui/Button";
import { AiProviderSettingsPanel } from "../../features/ai/components/AiProviderSettingsPanel";

export function AppShell(): JSX.Element {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex items-center justify-between rounded-panel border border-zinc-200 bg-white/80 px-5 py-4 shadow-panel backdrop-blur">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">SpecComposer</p>
          <h1 className="text-xl font-semibold text-ink">Structured Spec Workspace</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={() => setIsSettingsOpen(true)} aria-label="Open AI provider settings">
            AI Settings
          </Button>
          <Button variant="ghost" onClick={toggleSidebar} aria-label="Toggle outline panel">
            {sidebarOpen ? "Hide Outline" : "Show Outline"}
          </Button>
        </div>
      </header>

      <main className="grid flex-1 gap-6 lg:grid-cols-[260px_1fr]">
        {sidebarOpen ? (
          <aside className="rounded-panel border border-zinc-200 bg-white/90 p-4 shadow-panel">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Outline</h2>
            <p className="mt-3 text-sm text-zinc-600">Block navigation and document list will live here.</p>
          </aside>
        ) : null}
        <section className="rounded-panel border border-zinc-200 bg-white p-5 shadow-panel">
          <Outlet />
        </section>
      </main>
      {isSettingsOpen ? <AiProviderSettingsPanel onClose={() => setIsSettingsOpen(false)} /> : null}
    </div>
  );
}
