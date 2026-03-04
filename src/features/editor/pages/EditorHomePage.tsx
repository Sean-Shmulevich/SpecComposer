import { useEffect, useRef, useState, type DragEvent } from "react";

import { Card } from "../../../shared/ui/Card";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import {
  PREDEFINED_AI_ACTIONS,
  STAKEHOLDER_REVIEW_PERSONAS,
  getAllowedScopesForAction,
  isScopeAllowedForAction,
  isStakeholderReviewAction,
  useEditorStore,
  type ActionModel,
  type DocumentModel,
  type StakeholderReviewPersona,
  type SuggestionOutputModel,
} from "../model";
import { MarkdownEditor } from "../components/MarkdownEditor";
import { MarkdownPreview } from "../ui/MarkdownPreview";
import { requestProviderCompletion } from "../../ai/lib/providerClient";
import { buildActionPrompt } from "../../ai/lib/promptBuilder";
import { isProviderSettingsConfigured } from "../../ai/model/providerSettings";
import { useProviderSettingsStore } from "../../ai/model/providerSettingsStore";
import type { ActionScope } from "../model";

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
  const createSuggestionRun = useEditorStore((state) => state.createSuggestionRun);
  const completeSuggestionRun = useEditorStore((state) => state.completeSuggestionRun);
  const failSuggestionRun = useEditorStore((state) => state.failSuggestionRun);
  const dismissSuggestionRun = useEditorStore((state) => state.dismissSuggestionRun);
  const setSuggestionPanelCollapsed = useEditorStore((state) => state.setSuggestionPanelCollapsed);
  const clearPendingActionTarget = useEditorStore((state) => state.clearPendingActionTarget);
  const pendingActionTarget = useEditorStore((state) => state.pendingActionTarget);
  const clearError = useEditorStore((state) => state.clearError);
  const [draggedBlockId, setDraggedBlockId] = useState<string | null>(null);
  const [dropTargetBlockId, setDropTargetBlockId] = useState<string | null>(null);
  const [openActionMenuBlockId, setOpenActionMenuBlockId] = useState<string | null>(null);
  const [selectedActionScope, setSelectedActionScope] = useState<ActionScope>("block");
  const [selectedStakeholderPersona, setSelectedStakeholderPersona] = useState<StakeholderReviewPersona>("Developer");
  const [copiedSuggestionId, setCopiedSuggestionId] = useState<string | null>(null);
  const completionTimerMapRef = useRef<Record<string, number>>({});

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

  const handleActionSelect = (
    targetBlockId: string,
    action: ActionModel,
    scope: ActionScope,
    stakeholderPersona?: StakeholderReviewPersona,
  ): void => {
    createSuggestionRun({
      blockId: targetBlockId,
      actionId: action.id,
      scope,
      stakeholderPersona,
    });
    setOpenActionMenuBlockId(null);
  };

  const handleCopySuggestion = async (suggestion: SuggestionOutputModel): Promise<void> => {
    if (!suggestion.outputMarkdown.trim()) {
      return;
    }

    const didCopy = await copyTextToClipboard(suggestion.outputMarkdown);
    if (!didCopy) {
      failSuggestionRun(suggestion.id, "Unable to copy output. Clipboard access may be blocked.");
      return;
    }

    setCopiedSuggestionId(suggestion.id);
    window.setTimeout(() => {
      setCopiedSuggestionId((current) => (current === suggestion.id ? null : current));
    }, 1200);
  };

  useEffect(() => {
    const loadingSuggestions = document.suggestions.filter((suggestion) => suggestion.status === "loading");

    for (const suggestion of loadingSuggestions) {
      if (completionTimerMapRef.current[suggestion.id]) {
        continue;
      }

      completionTimerMapRef.current[suggestion.id] = window.setTimeout(() => {
        delete completionTimerMapRef.current[suggestion.id];

        const latestEditorState = useEditorStore.getState();
        const latestSuggestion = latestEditorState.document.suggestions.find((candidate) => candidate.id === suggestion.id);

        if (!latestSuggestion || latestSuggestion.status !== "loading") {
          return;
        }

        void generateSuggestionOutput(latestSuggestion, latestEditorState.document, completeSuggestionRun, failSuggestionRun);
      }, 600);
    }
  }, [completeSuggestionRun, document.suggestions, failSuggestionRun]);

  useEffect(() => {
    return () => {
      for (const timeoutId of Object.values(completionTimerMapRef.current)) {
        window.clearTimeout(timeoutId);
      }
      completionTimerMapRef.current = {};
    };
  }, []);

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

      {pendingActionTarget ? (
        <Card title="AI Action Selected" className="border-teal-200 bg-teal-50/70">
          <p className="text-sm text-teal-900" aria-live="polite">
            <span className="font-semibold">{getActionNameById(pendingActionTarget.actionId)}</span> is targeted to Block{" "}
            {getBlockOrderById(document.blocks, pendingActionTarget.blockId) + 1}
            {pendingActionTarget.scope === "document" ? " with document scope." : " with block scope."}
            {pendingActionTarget.stakeholderPersona ? ` Persona: ${pendingActionTarget.stakeholderPersona}.` : ""}
          </p>
          <div className="mt-2">
            <Button variant="ghost" onClick={clearPendingActionTarget}>
              Clear
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="space-y-4">
        {document.blocks.map((block, index) => {
          const isFirst = index === 0;
          const isLast = index === document.blocks.length - 1;
          const disableDelete = document.blocks.length === 1;
          const availableActions = [...PREDEFINED_AI_ACTIONS, ...document.customActions];

          return (
            <div key={block.id}>
              <BlockEditorCard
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
              <BlockSuggestionList
                blockOrder={index}
                suggestions={document.suggestions.filter((suggestion) => suggestion.sourceBlockId === block.id && suggestion.status !== "dismissed")}
                copiedSuggestionId={copiedSuggestionId}
                onDismissSuggestion={dismissSuggestionRun}
                onToggleSuggestionCollapsed={setSuggestionPanelCollapsed}
                onCopySuggestion={handleCopySuggestion}
              />
              {isLast ? null : (
                <BetweenBlockAiTrigger
                  sourceBlockId={block.id}
                  sourceBlockOrder={index}
                  isMenuOpen={openActionMenuBlockId === block.id}
                  actions={availableActions}
                  selectedScope={selectedActionScope}
                  onScopeChange={setSelectedActionScope}
                  selectedStakeholderPersona={selectedStakeholderPersona}
                  onStakeholderPersonaChange={setSelectedStakeholderPersona}
                  onOpenMenu={setOpenActionMenuBlockId}
                  onCloseMenu={() => setOpenActionMenuBlockId(null)}
                  onActionSelect={handleActionSelect}
                />
              )}
            </div>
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
    <div className="space-y-2">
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
    </div>
  );
}

type BetweenBlockAiTriggerProps = {
  sourceBlockId: string;
  sourceBlockOrder: number;
  isMenuOpen: boolean;
  actions: ActionModel[];
  selectedScope: ActionScope;
  onScopeChange: (scope: ActionScope) => void;
  selectedStakeholderPersona: StakeholderReviewPersona;
  onStakeholderPersonaChange: (persona: StakeholderReviewPersona) => void;
  onOpenMenu: (sourceBlockId: string) => void;
  onCloseMenu: () => void;
  onActionSelect: (
    sourceBlockId: string,
    action: ActionModel,
    scope: ActionScope,
    stakeholderPersona?: StakeholderReviewPersona,
  ) => void;
};

function BetweenBlockAiTrigger({
  sourceBlockId,
  sourceBlockOrder,
  isMenuOpen,
  actions,
  selectedScope,
  onScopeChange,
  selectedStakeholderPersona,
  onStakeholderPersonaChange,
  onOpenMenu,
  onCloseMenu,
  onActionSelect,
}: BetweenBlockAiTriggerProps): JSX.Element {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent): void => {
      if (!menuRef.current?.contains(event.target as Node)) {
        onCloseMenu();
      }
    };

    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onCloseMenu();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isMenuOpen, onCloseMenu]);

  return (
    <div
      className="group relative flex h-10 items-center justify-center"
      aria-label={`AI actions after block ${sourceBlockOrder + 1}`}
      ref={menuRef}
    >
      <div className="h-px w-full bg-zinc-200" />
      <Button
        aria-expanded={isMenuOpen}
        aria-haspopup="menu"
        aria-label={`Open AI actions between block ${sourceBlockOrder + 1} and block ${sourceBlockOrder + 2}`}
        className={`absolute rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-700 shadow-sm ring-teal-500/40 transition ${
          isMenuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
        }`}
        variant="ghost"
        onClick={() => (isMenuOpen ? onCloseMenu() : onOpenMenu(sourceBlockId))}
      >
        + AI
      </Button>
      {isMenuOpen ? (
        <div
          className="absolute left-1/2 top-8 z-20 w-[min(34rem,calc(100vw-2.5rem))] -translate-x-1/2 rounded-xl border border-zinc-200 bg-white p-2 shadow-panel"
          role="menu"
        >
          <p className="px-2 pb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
            Run action for block {sourceBlockOrder + 1}
          </p>
          <div className="mb-2 flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
            <span className="text-xs font-medium uppercase tracking-wide text-zinc-600">Scope</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                  selectedScope === "block" ? "bg-zinc-900 text-white" : "bg-white text-zinc-700"
                }`}
                aria-label="Select block scope"
                onClick={() => onScopeChange("block")}
              >
                Block
              </button>
              <button
                type="button"
                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                  selectedScope === "document" ? "bg-zinc-900 text-white" : "bg-white text-zinc-700"
                }`}
                aria-label="Select document scope"
                onClick={() => onScopeChange("document")}
              >
                Document
              </button>
            </div>
          </div>
          <div className="mb-2 flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
            <label className="text-xs font-medium uppercase tracking-wide text-zinc-600" htmlFor={`stakeholder-persona-${sourceBlockId}`}>
              Stakeholder Persona
            </label>
            <select
              id={`stakeholder-persona-${sourceBlockId}`}
              aria-label="Select stakeholder persona"
              className="rounded-md border border-zinc-300 bg-white px-2 py-1 text-xs font-medium text-zinc-800"
              value={selectedStakeholderPersona}
              onChange={(event) => onStakeholderPersonaChange(event.target.value as StakeholderReviewPersona)}
            >
              {STAKEHOLDER_REVIEW_PERSONAS.map((persona) => (
                <option key={persona} value={persona}>
                  {persona}
                </option>
              ))}
            </select>
          </div>
          <ul className="space-y-1">
            {actions.map((action) => (
              <li key={action.id}>
                {(() => {
                  const scopeAllowed = isScopeAllowedForAction(action, selectedScope);
                  const allowedScopes = getAllowedScopesForAction(action);
                  const scopeHint = allowedScopes.length === 1 ? `Only ${allowedScopes[0]} scope` : "Block or document scope";
                  const stakeholderPersona = isStakeholderReviewAction(action) ? selectedStakeholderPersona : undefined;

                  return (
                    <button
                      className="flex w-full items-start justify-between gap-3 rounded-lg border border-transparent px-3 py-2 text-left hover:border-zinc-200 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-transparent disabled:hover:bg-transparent"
                      role="menuitem"
                      onClick={() => onActionSelect(sourceBlockId, action, selectedScope, stakeholderPersona)}
                      disabled={!scopeAllowed}
                      aria-disabled={!scopeAllowed}
                      title={!scopeAllowed ? scopeHint : undefined}
                    >
                      <span>
                        <span className="text-sm font-medium text-zinc-900">{action.name}</span>
                        <span className="mt-1 block text-xs text-zinc-600">{action.description}</span>
                        {!scopeAllowed ? <span className="mt-1 block text-[11px] text-amber-700">{scopeHint}</span> : null}
                      </span>
                      {allowedScopes.includes("document") ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-1 text-[11px] font-semibold text-sky-900">
                          <GlobeIcon />
                          {allowedScopes.length === 1 ? "Document" : "Doc Opt-In"}
                        </span>
                      ) : (
                        <span className="rounded-full bg-zinc-100 px-2 py-1 text-[11px] font-semibold text-zinc-700">Block</span>
                      )}
                    </button>
                  );
                })()}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

type BlockSuggestionListProps = {
  blockOrder: number;
  suggestions: SuggestionOutputModel[];
  copiedSuggestionId: string | null;
  onDismissSuggestion: (suggestionId: string) => void;
  onToggleSuggestionCollapsed: (suggestionId: string, isCollapsed: boolean) => void;
  onCopySuggestion: (suggestion: SuggestionOutputModel) => Promise<void>;
};

function BlockSuggestionList({
  blockOrder,
  suggestions,
  copiedSuggestionId,
  onDismissSuggestion,
  onToggleSuggestionCollapsed,
  onCopySuggestion,
}: BlockSuggestionListProps): JSX.Element | null {
  if (suggestions.length === 0) {
    return null;
  }

  const sortedSuggestions = [...suggestions].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <div className="mt-3 space-y-2">
      {sortedSuggestions.map((suggestion, index) => (
        <Card
          key={suggestion.id}
          title={`Suggestion ${index + 1}: ${getActionNameById(suggestion.actionId)}`}
          className="border-teal-200 bg-teal-50/40"
        >
          <div
            className="space-y-3"
            aria-label={`Suggestion ${index + 1} for block ${blockOrder + 1}`}
            data-suggestion-status={suggestion.status}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-teal-800">
                {suggestion.scope === "document" ? "Document scope" : "Block scope"}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  aria-label={`Toggle suggestion ${index + 1} for block ${blockOrder + 1}`}
                  variant="ghost"
                  onClick={() => onToggleSuggestionCollapsed(suggestion.id, !suggestion.isCollapsed)}
                >
                  {suggestion.isCollapsed ? "Expand" : "Collapse"}
                </Button>
                <Button
                  variant="secondary"
                  aria-label={`Copy all from suggestion ${index + 1} for block ${blockOrder + 1}`}
                  disabled={suggestion.status !== "ready" || !suggestion.outputMarkdown.trim()}
                  onClick={() => void onCopySuggestion(suggestion)}
                >
                  {copiedSuggestionId === suggestion.id ? "Copied" : "Copy All"}
                </Button>
                <Button aria-label={`Dismiss suggestion ${index + 1} for block ${blockOrder + 1}`} variant="ghost" onClick={() => onDismissSuggestion(suggestion.id)}>
                  Dismiss
                </Button>
              </div>
            </div>

            {suggestion.isCollapsed ? null : (
              <div className="rounded-lg border border-teal-200/80 bg-white px-3 py-2">
                {suggestion.status === "loading" ? (
                  <p className="text-sm text-zinc-700">Generating suggestion output...</p>
                ) : null}
                {suggestion.status === "error" ? (
                  <p className="text-sm text-rose-700">Suggestion failed: {suggestion.errorMessage ?? "Unknown error."}</p>
                ) : null}
                {suggestion.status === "ready" ? <MarkdownPreview markdown={suggestion.outputMarkdown} /> : null}
              </div>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}

function getActionNameById(actionId: string): string {
  const predefinedAction = PREDEFINED_AI_ACTIONS.find((action) => action.id === actionId);
  return predefinedAction?.name ?? actionId;
}

function getActionById(actionId: string, actions: ActionModel[]): ActionModel | undefined {
  return actions.find((action) => action.id === actionId);
}

async function generateSuggestionOutput(
  suggestion: SuggestionOutputModel,
  document: DocumentModel,
  completeSuggestionRun: (suggestionId: string, outputMarkdown: string) => void,
  failSuggestionRun: (suggestionId: string, errorMessage: string) => void,
): Promise<void> {
  try {
    const action = getActionById(suggestion.actionId, [...PREDEFINED_AI_ACTIONS, ...document.customActions]);

    if (!action) {
      throw new Error(`Action not found: ${suggestion.actionId}`);
    }

    const providerSettings = useProviderSettingsStore.getState().savedSettings;

    if (!isProviderSettingsConfigured(providerSettings)) {
      completeSuggestionRun(suggestion.id, buildMockSuggestionOutput(suggestion));
      return;
    }

    const prompt = buildActionPrompt({
      action,
      suggestion,
      blocks: document.blocks,
    });

    const output = await requestProviderCompletion({
      settings: providerSettings,
      systemPrompt: prompt.systemPrompt,
      userPrompt: prompt.userPrompt,
    });

    completeSuggestionRun(suggestion.id, output);
  } catch (error) {
    failSuggestionRun(suggestion.id, toErrorMessage(error));
  }
}

function buildMockSuggestionOutput(suggestion: SuggestionOutputModel): string {
  const actionName = getActionNameById(suggestion.actionId);
  const sourceTitle = suggestion.sourceBlockSnapshot.title || `Block ${suggestion.sourceBlockSnapshot.order + 1}`;
  const sourceMarkdown = suggestion.sourceBlockSnapshot.markdown.trim() || "_No source content provided._";
  const personaLine = suggestion.stakeholderPersona ? `Stakeholder Persona: **${suggestion.stakeholderPersona}**` : undefined;

  return [
    `### ${actionName} Suggestions`,
    "",
    `Source block: **${sourceTitle}**`,
    `Scope: **${suggestion.scope === "document" ? "Document" : "Block"}**`,
    personaLine,
    "",
    "1. Clarify measurable outcomes and acceptance criteria.",
    "2. Add at least one edge case to prevent ambiguous implementation.",
    "3. Confirm dependencies and constraints before finalizing this section.",
    "",
    "#### Source Snapshot",
    "",
    sourceMarkdown,
  ].join("\n");
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to selection copy if clipboard API is not available.
    }
  }

  if (typeof document === "undefined") {
    return false;
  }

  const textArea = document.createElement("textarea");
  textArea.value = text;
  textArea.setAttribute("readonly", "true");
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";
  textArea.style.pointerEvents = "none";

  document.body.appendChild(textArea);
  textArea.select();

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  document.body.removeChild(textArea);

  return copied;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return "Unexpected suggestion error.";
}

function getBlockOrderById(blocks: { id: string }[], blockId: string): number {
  const blockOrder = blocks.findIndex((block) => block.id === blockId);
  return blockOrder < 0 ? 0 : blockOrder;
}

function GlobeIcon(): JSX.Element {
  return (
    <svg aria-hidden="true" className="h-3 w-3" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2.75 10H17.25M10 2.75C11.97 4.66 13.1 7.25 13.1 10C13.1 12.75 11.97 15.34 10 17.25C8.03 15.34 6.9 12.75 6.9 10C6.9 7.25 8.03 4.66 10 2.75Z" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
