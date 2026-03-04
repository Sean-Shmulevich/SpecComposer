export const ACTION_SCOPES = ["block", "document"] as const;

export type ActionScope = (typeof ACTION_SCOPES)[number];

export const ACTION_TYPES = ["predefined", "custom"] as const;

export type ActionType = (typeof ACTION_TYPES)[number];

export const SUGGESTION_STATUSES = ["loading", "ready", "error", "dismissed"] as const;

export type SuggestionStatus = (typeof SUGGESTION_STATUSES)[number];

export interface BlockSnapshot {
  id: string;
  title: string;
  markdown: string;
  order: number;
}

export interface BlockModel {
  id: string;
  title: string;
  markdown: string;
  order: number;
  isCollapsed: boolean;
}

export interface ActionModel {
  id: string;
  name: string;
  type: ActionType;
  scope: ActionScope;
  description?: string;
  promptTemplate?: string;
}

export interface SuggestionOutputModel {
  id: string;
  sourceBlockId: string;
  sourceBlockSnapshot: BlockSnapshot;
  actionId: string;
  scope: ActionScope;
  status: SuggestionStatus;
  outputMarkdown: string;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
  dismissedAt?: string;
}

export interface DocumentModel {
  id: string;
  title: string;
  blocks: BlockModel[];
  suggestions: SuggestionOutputModel[];
  customActions: ActionModel[];
  createdAt: string;
  updatedAt: string;
}

export type CreateBlockInput = {
  id?: string;
  title?: string;
  markdown?: string;
  order: number;
  isCollapsed?: boolean;
};

export type CreateSuggestionInput = {
  id?: string;
  sourceBlock: BlockModel;
  actionId: string;
  scope: ActionScope;
};

export function createDocument(input?: Partial<Pick<DocumentModel, "id" | "title" | "blocks" | "suggestions" | "customActions">>): DocumentModel {
  const now = toIsoNow();

  const blocks = reindexBlocks(input?.blocks ?? []);

  return {
    id: input?.id ?? createId("doc"),
    title: input?.title?.trim() || "Untitled Spec",
    blocks,
    suggestions: input?.suggestions ?? [],
    customActions: input?.customActions ?? [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createBlock(input: CreateBlockInput): BlockModel {
  assertOrder(input.order);

  return {
    id: input.id ?? createId("block"),
    title: input.title?.trim() || "Untitled Block",
    markdown: input.markdown ?? "",
    order: input.order,
    isCollapsed: input.isCollapsed ?? false,
  };
}

export function reindexBlocks(blocks: BlockModel[]): BlockModel[] {
  return [...blocks]
    .sort((a, b) => a.order - b.order)
    .map((block, index) => ({ ...block, order: index }));
}

export function setBlockCollapsed(block: BlockModel, isCollapsed: boolean): BlockModel {
  return {
    ...block,
    isCollapsed,
  };
}

export function createSuggestion(input: CreateSuggestionInput): SuggestionOutputModel {
  assertScope(input.scope);

  const now = toIsoNow();

  return {
    id: input.id ?? createId("suggestion"),
    sourceBlockId: input.sourceBlock.id,
    sourceBlockSnapshot: snapshotBlock(input.sourceBlock),
    actionId: input.actionId,
    scope: input.scope,
    status: "loading",
    outputMarkdown: "",
    createdAt: now,
    updatedAt: now,
  };
}

export function completeSuggestion(suggestion: SuggestionOutputModel, outputMarkdown: string): SuggestionOutputModel {
  assertSuggestionStatusTransition(suggestion.status, "ready");

  return {
    ...suggestion,
    status: "ready",
    outputMarkdown,
    errorMessage: undefined,
    updatedAt: toIsoNow(),
  };
}

export function failSuggestion(suggestion: SuggestionOutputModel, errorMessage: string): SuggestionOutputModel {
  assertSuggestionStatusTransition(suggestion.status, "error");

  return {
    ...suggestion,
    status: "error",
    errorMessage,
    updatedAt: toIsoNow(),
  };
}

export function dismissSuggestion(suggestion: SuggestionOutputModel): SuggestionOutputModel {
  assertSuggestionStatusTransition(suggestion.status, "dismissed");

  const now = toIsoNow();

  return {
    ...suggestion,
    status: "dismissed",
    dismissedAt: now,
    updatedAt: now,
  };
}

function snapshotBlock(block: BlockModel): BlockSnapshot {
  return {
    id: block.id,
    title: block.title,
    markdown: block.markdown,
    order: block.order,
  };
}

function assertScope(scope: string): asserts scope is ActionScope {
  if (!ACTION_SCOPES.includes(scope as ActionScope)) {
    throw new Error(`Invalid action scope: ${scope}`);
  }
}

function assertOrder(order: number): void {
  if (!Number.isInteger(order) || order < 0) {
    throw new Error(`Block order must be a non-negative integer. Received: ${order}`);
  }
}

function assertSuggestionStatusTransition(from: SuggestionStatus, to: SuggestionStatus): void {
  if (from === "dismissed") {
    throw new Error(`Cannot transition suggestion from ${from} to ${to}.`);
  }

  if ((from === "ready" || from === "error") && to !== "dismissed") {
    throw new Error(`Cannot transition suggestion from ${from} to ${to}.`);
  }

  if (from === "loading" && to === "loading") {
    throw new Error("Suggestion is already loading.");
  }
}

function toIsoNow(): string {
  return new Date().toISOString();
}

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }

  return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}
