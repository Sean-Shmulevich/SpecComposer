import { useEffect, useState, type DragEvent } from "react";

import { Card } from "../../../shared/ui/Card";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import { useEditorStore } from "../model";
import { MarkdownEditor } from "../components/MarkdownEditor";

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
  const moveBlockToIndex = useEditorStore((state) => state.moveBlockToIndex);
  const setBlockCollapsed = useEditorStore((state) => state.setBlockCollapsed);
  const clearError = useEditorStore((state) => state.clearError);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dropTargetBlockId, setDropTargetBlockId] = useState<string | null>(null);

  const handleDragStart = (event: DragEvent<HTMLElement>, blockId: string): void => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", blockId);
    setDraggedBlockId(blockId);
  };

  const handleDragOver = (event: DragEvent<HTMLElement>, blockId: string): void => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTargetBlockId(blockId);
  };

  const handleDrop = (event: DragEvent<HTMLElement>, targetIndex: number): void => {
    event.preventDefault();

    // Some browsers/tests can lose the payload during drag operations, so we keep a local fallback.
    const draggedId = event.dataTransfer.getData("text/plain") || draggedBlockId;

    if (!draggedId) {
      setDropTargetBlockId(null);
      return;
    }

    const targetBlock = document.blocks[targetIndex];
    if (!targetBlock || targetBlock.id === draggedId) {
      setDraggedBlockId(null);
      setDropTargetBlockId(null);
      return;
    }

    moveBlockToIndex(draggedId, targetIndex);
    setDraggedBlockId(null);
    setDropTargetBlockId(null);
  };

  const handleDragEnd = (): void => {
    setDraggedBlockId(null);
    setDropTargetBlockId(null);
  };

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
              isCollapsed={block.isCollapsed}
              isDragActive={dropTargetBlockId === block.id && draggedBlockId !== block.id}
              isFirst={isFirst}
              isLast={isLast}
              disableDelete={disableDelete}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
              onToggleCollapsed={setBlockCollapsed}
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
  isCollapsed: boolean;
  isDragActive: boolean;
  isFirst: boolean;
  isLast: boolean;
  disableDelete: boolean;
  onDragStart: (event: DragEvent<HTMLElement>, blockId: string) => void;
  onDragOver: (event: DragEvent<HTMLElement>, blockId: string) => void;
  onDrop: (event: DragEvent<HTMLElement>, targetIndex: number) => void;
  onDragEnd: () => void;
  onToggleCollapsed: (blockId: string, isCollapsed: boolean) => void;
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
  isCollapsed,
  isDragActive,
  isFirst,
  isLast,
  disableDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onToggleCollapsed,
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
    <Card
      title={`Block ${order + 1}`}
      className={`bg-white transition-shadow ${isDragActive ? "ring-2 ring-accent/40" : ""}`}
    >
      <div
        aria-label={`Block ${order + 1} container`}
        className="space-y-3"
        onDragOver={(event) => onDragOver(event, blockId)}
        onDrop={(event) => onDrop(event, order)}
      >
        <div className="flex items-center justify-end gap-2">
          <Button
            aria-label={`Drag block ${order + 1} to reorder`}
            className="cursor-grab px-3 active:cursor-grabbing"
            draggable
            variant="ghost"
            onDragStart={(event) => onDragStart(event, blockId)}
            onDragEnd={onDragEnd}
          >
            Drag
          </Button>
          <Button variant="ghost" onClick={() => onToggleCollapsed(blockId, !isCollapsed)}>
            {isCollapsed ? "Expand" : "Collapse"}
          </Button>
        </div>

        {isCollapsed ? (
          <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm font-medium text-zinc-800">{title}</p>
        ) : (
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
        )}

        {isCollapsed ? null : (
          <MarkdownEditor
            blockLabel={`Block ${order + 1}`}
            markdown={markdown}
            onChange={(nextMarkdown) => onMarkdownChange(blockId, nextMarkdown)}
          />
        )}
        {isCollapsed ? null : (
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
        )}
      </div>
    </Card>
  );
}
