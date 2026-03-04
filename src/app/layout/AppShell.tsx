import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import { useUiStore } from "../store/uiStore";
import { Button } from "../../shared/ui/Button";
import { Input } from "../../shared/ui/Input";
import { AiProviderSettingsPanel } from "../../features/ai/components/AiProviderSettingsPanel";
import { useEditorStore } from "../../features/editor/model";
import { downloadMarkdownExport, serializeDocumentToMarkdown } from "../../features/editor/lib/markdownExport";

export function AppShell(): JSX.Element {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const documents = useEditorStore((state) => state.documents);
  const activeDocumentId = useEditorStore((state) => state.activeDocumentId);
  const activeDocument = useEditorStore((state) => state.document);
  const createDocument = useEditorStore((state) => state.createDocument);
  const switchDocument = useEditorStore((state) => state.switchDocument);
  const renameDocument = useEditorStore((state) => state.renameDocument);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState(activeDocument.title);
  const [exportError, setExportError] = useState<string | undefined>(undefined);

  useEffect(() => {
    setTitleDraft(activeDocument.title);
  }, [activeDocument.id, activeDocument.title]);

  const commitTitle = (): void => {
    renameDocument(activeDocument.id, titleDraft);
  };

  const handleExportMarkdown = (): void => {
    try {
      const markdown = serializeDocumentToMarkdown(activeDocument);
      downloadMarkdownExport(activeDocument.title, markdown);
      setExportError(undefined);
    } catch (error) {
      setExportError(toErrorMessage(error));
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-6 flex items-center justify-between rounded-panel border border-zinc-200 bg-white/80 px-5 py-4 shadow-panel backdrop-blur">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500">SpecComposer</p>
          <h1 className="text-xl font-semibold text-ink">Structured Spec Workspace</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={handleExportMarkdown} aria-label="Export current document as Markdown">
            Export Markdown
          </Button>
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
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500">Documents</h2>
              <Button variant="ghost" onClick={() => createDocument()} aria-label="Create new document">
                New
              </Button>
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500" htmlFor="active-document-title">
                Active title
              </label>
              <Input
                id="active-document-title"
                aria-label="Active document title"
                value={titleDraft}
                onChange={(event) => setTitleDraft(event.target.value)}
                onBlur={commitTitle}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    commitTitle();
                  }
                }}
              />
            </div>

            <ul className="mt-4 space-y-2" aria-label="Document list">
              {documents.map((document) => {
                const isActive = document.id === activeDocumentId;
                return (
                  <li key={document.id}>
                    <button
                      type="button"
                      onClick={() => switchDocument(document.id)}
                      className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                        isActive
                          ? "border-accent bg-accent/10 text-zinc-900"
                          : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"
                      }`}
                      aria-current={isActive ? "true" : undefined}
                      aria-label={`Open document ${document.title}`}
                    >
                      <p className="truncate font-medium">{document.title}</p>
                      <p className="mt-0.5 text-xs text-zinc-500">{document.blocks.length} blocks</p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        ) : null}
        <section className="rounded-panel border border-zinc-200 bg-white p-5 shadow-panel">
          <Outlet />
        </section>
      </main>
      {exportError ? (
        <p className="mt-4 text-sm text-rose-700" role="alert">
          Export failed: {exportError}
        </p>
      ) : null}
      {isSettingsOpen ? <AiProviderSettingsPanel onClose={() => setIsSettingsOpen(false)} /> : null}
    </div>
  );
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unexpected export error.";
}
