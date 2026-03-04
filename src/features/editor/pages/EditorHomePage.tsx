import { useEffect, useState } from "react";

import { Card } from "../../../shared/ui/Card";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import { TextArea } from "../../../shared/ui/TextArea";
import { useEditorStore } from "../model";

export function EditorHomePage(): JSX.Element {
  const document = useEditorStore((state) => state.document);
  const lastError = useEditorStore((state) => state.lastError);
  const updateBlockTitle = useEditorStore((state) => state.updateBlockTitle);
  const updateBlockMarkdown = useEditorStore((state) => state.updateBlockMarkdown);
  const addBlock = useEditorStore((state) => state.addBlock);
  const duplicateBlock = useEditorStore((state) => state.duplicateBlock);
  const deleteBlock = useEditorStore((state) => state.deleteBlock);
  const moveBlockUp = useEditorStore((state) => state.moveBlockUp);
  const moveBlockDown = useEditorStore((state) => state.moveBlockDown);
  const clearError = useEditorStore((state) => state.clearError);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-ink">{document.title}</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Edit your spec as ordered blocks. Reorder, duplicate, remove, and add new sections as you draft.
        </p>
      </div>

      {lastError ? (
        <Card title="Editor Error" className="border-rose-200 bg-rose-50">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-rose-700">{lastError}</p>
            <Button variant="ghost" onClick={clearError}>
              Dismiss
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="space-y-4">
        {document.blocks.map((block, index) => {
          const isFirst = index === 0;
          const isLast = index === document.blocks.length - 1;
          const disableDelete = document.blocks.length === 1;

          return (
            <BlockEditorCard
              key={block.id}
              blockId={block.id}
              order={block.order}
              title={block.title}
              markdown={block.markdown}
              isFirst={isFirst}
              isLast={isLast}
              disableDelete={disableDelete}
              onMoveUp={moveBlockUp}
              onMoveDown={moveBlockDown}
              onAddBelow={addBlock}
              onDuplicate={duplicateBlock}
              onDelete={deleteBlock}
              onTitleCommit={updateBlockTitle}
              onMarkdownChange={updateBlockMarkdown}
            />
          );
        })}
      </div>

      <div className="flex justify-end">
        <Button onClick={() => addBlock()}>Add Block</Button>
      </div>
    </div>
  );
}

type BlockEditorCardProps = {
  blockId: string;
  order: number;
  title: string;
  markdown: string;
  isFirst: boolean;
  isLast: boolean;
  disableDelete: boolean;
  onMoveUp: (blockId: string) => void;
  onMoveDown: (blockId: string) => void;
  onAddBelow: (blockId: string) => void;
  onDuplicate: (blockId: string) => void;
  onDelete: (blockId: string) => void;
  onTitleCommit: (blockId: string, title: string) => void;
  onMarkdownChange: (blockId: string, markdown: string) => void;
};

function BlockEditorCard({
  blockId,
  order,
  title,
  markdown,
  isFirst,
  isLast,
  disableDelete,
  onMoveUp,
  onMoveDown,
  onAddBelow,
  onDuplicate,
  onDelete,
  onTitleCommit,
  onMarkdownChange,
}: BlockEditorCardProps): JSX.Element {
  const [titleDraft, setTitleDraft] = useState(title);

  useEffect(() => {
    setTitleDraft(title);
  }, [title]);

  return (
    <Card title={`Block ${order + 1}`} className="bg-white">
      <div className="space-y-3">
        <Input
          aria-label={`Block ${order + 1} title`}
          placeholder="Block title (e.g. Functional Requirements)"
          value={titleDraft}
          onChange={(event) => setTitleDraft(event.target.value)}
          onBlur={() => onTitleCommit(blockId, titleDraft)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onTitleCommit(blockId, titleDraft);
              event.currentTarget.blur();
            }
          }}
        />
        <div className="rounded-lg border border-zinc-200 bg-zinc-50/50 p-2">
          <TextArea
            aria-label={`Block ${order + 1} markdown`}
            rows={8}
            placeholder="Write block markdown here..."
            value={markdown}
            onChange={(event) => onMarkdownChange(blockId, event.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="ghost" disabled={isFirst} onClick={() => onMoveUp(blockId)}>
            Move Up
          </Button>
          <Button variant="ghost" disabled={isLast} onClick={() => onMoveDown(blockId)}>
            Move Down
          </Button>
          <Button variant="secondary" onClick={() => onAddBelow(blockId)}>
            Add Below
          </Button>
          <Button variant="secondary" onClick={() => onDuplicate(blockId)}>
            Duplicate
          </Button>
          <Button variant="ghost" disabled={disableDelete} onClick={() => onDelete(blockId)}>
            Delete
          </Button>
        </div>
      </div>
    </Card>
  );
}
