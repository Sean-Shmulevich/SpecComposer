import { useMemo, useState } from "react";

import { Button } from "../../../shared/ui";
import { TextArea } from "../../../shared/ui/TextArea";
import { cn } from "../../../shared/lib/cn";
import { renderMarkdownToHtml } from "../lib/markdownPreview";

type EditorMode = "edit" | "preview";

type MarkdownEditorProps = {
  blockLabel: string;
  markdown: string;
  onChange: (markdown: string) => void;
};

export function MarkdownEditor({ blockLabel, markdown, onChange }: MarkdownEditorProps): JSX.Element {
  const [mode, setMode] = useState<EditorMode>("edit");
  const previewHtml = useMemo(() => renderMarkdownToHtml(markdown), [markdown]);
  const isPreview = mode === "preview";

  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-2">
      <div className="mb-2 flex items-center justify-end gap-2">
        <Button
          variant={isPreview ? "ghost" : "secondary"}
          aria-pressed={!isPreview}
          aria-label={`${blockLabel} edit mode`}
          onClick={() => setMode("edit")}
        >
          Edit
        </Button>
        <Button
          variant={isPreview ? "secondary" : "ghost"}
          aria-pressed={isPreview}
          aria-label={`${blockLabel} preview mode`}
          onClick={() => setMode("preview")}
        >
          Preview
        </Button>
      </div>

      {isPreview ? (
        <div
          aria-label={`${blockLabel} markdown preview`}
          className={cn("markdown-preview min-h-40 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900", !markdown.trim() && "text-zinc-400")}
          dangerouslySetInnerHTML={{ __html: previewHtml || "<p>Nothing to preview yet.</p>" }}
        />
      ) : (
        <TextArea
          aria-label={`${blockLabel} markdown`}
          rows={8}
          placeholder="Write block markdown here..."
          value={markdown}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  );
}
