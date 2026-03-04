export const ACTION_SCOPES = ["block", "document"] as const;

export type ActionScope = (typeof ACTION_SCOPES)[number];

export const ACTION_TYPES = ["predefined", "custom"] as const;

export type ActionType = (typeof ACTION_TYPES)[number];

export const STAKEHOLDER_REVIEW_PERSONAS = [
  "Developer",
  "Product Manager",
  "Security Engineer",
  "UX Designer",
  "Legal/Compliance",
] as const;

export type StakeholderReviewPersona = (typeof STAKEHOLDER_REVIEW_PERSONAS)[number];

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
  allowedScopes?: ActionScope[];
  description?: string;
  promptTemplate?: string;
}

export interface SuggestionOutputModel {
  id: string;
  sourceBlockId: string;
  sourceBlockSnapshot: BlockSnapshot;
  actionId: string;
  scope: ActionScope;
  stakeholderPersona?: StakeholderReviewPersona;
  status: SuggestionStatus;
  isCollapsed: boolean;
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
  stakeholderPersona?: StakeholderReviewPersona;
};

export type CreateBlockDraftInput = {
  title?: string;
  markdown?: string;
  isCollapsed?: boolean;
};

export type CreateActionInput = {
  id?: string;
  name: string;
  type: ActionType;
  scope: ActionScope;
  allowedScopes?: ActionScope[];
  description?: string;
  promptTemplate?: string;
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

export function updateBlockTitle(block: BlockModel, title: string): BlockModel {
  return {
    ...block,
    title: title.trim() || "Untitled Block",
  };
}

export function updateBlockMarkdown(block: BlockModel, markdown: string): BlockModel {
  return {
    ...block,
    markdown,
  };
}

export function appendBlock(blocks: BlockModel[], draft?: CreateBlockDraftInput): BlockModel[] {
  const newBlock = createBlock({
    order: blocks.length,
    title: draft?.title,
    markdown: draft?.markdown,
    isCollapsed: draft?.isCollapsed,
  });

  return [...reindexBlocks(blocks), newBlock];
}

export function insertBlockAt(blocks: BlockModel[], index: number, draft?: CreateBlockDraftInput): BlockModel[] {
  assertInsertIndex(index, blocks.length);

  const reindexedBlocks = reindexBlocks(blocks);

  const nextBlocks = [...reindexedBlocks];

  nextBlocks.splice(
    index,
    0,
    createBlock({
      order: index,
      title: draft?.title,
      markdown: draft?.markdown,
      isCollapsed: draft?.isCollapsed,
    }),
  );

  return reindexBlocks(nextBlocks);
}

export function removeBlockById(blocks: BlockModel[], blockId: string): BlockModel[] {
  assertAtLeastTwoBlocks(blocks.length);

  const nextBlocks = blocks.filter((block) => block.id !== blockId);

  if (nextBlocks.length === blocks.length) {
    throw new Error(`Block not found: ${blockId}`);
  }

  return reindexBlocks(nextBlocks);
}

export function duplicateBlockById(blocks: BlockModel[], blockId: string): BlockModel[] {
  const sourceBlock = blocks.find((block) => block.id === blockId);

  if (!sourceBlock) {
    throw new Error(`Block not found: ${blockId}`);
  }

  return insertBlockAt(blocks, sourceBlock.order + 1, {
    title: sourceBlock.title,
    markdown: sourceBlock.markdown,
    isCollapsed: sourceBlock.isCollapsed,
  });
}

export function moveBlockUpById(blocks: BlockModel[], blockId: string): BlockModel[] {
  const sourceBlock = blocks.find((block) => block.id === blockId);

  if (!sourceBlock) {
    throw new Error(`Block not found: ${blockId}`);
  }

  if (sourceBlock.order === 0) {
    return reindexBlocks(blocks);
  }

  return moveBlockToIndexById(blocks, blockId, sourceBlock.order - 1);
}

export function moveBlockDownById(blocks: BlockModel[], blockId: string): BlockModel[] {
  const sourceBlock = blocks.find((block) => block.id === blockId);

  if (!sourceBlock) {
    throw new Error(`Block not found: ${blockId}`);
  }

  const maxOrder = blocks.length - 1;

  if (sourceBlock.order === maxOrder) {
    return reindexBlocks(blocks);
  }

  return moveBlockToIndexById(blocks, blockId, sourceBlock.order + 1);
}

export function moveBlockToIndexById(blocks: BlockModel[], blockId: string, nextIndex: number): BlockModel[] {
  assertInsertIndex(nextIndex, blocks.length - 1);

  const reindexedBlocks = reindexBlocks(blocks);
  const sourceIndex = reindexedBlocks.findIndex((block) => block.id === blockId);

  if (sourceIndex < 0) {
    throw new Error(`Block not found: ${blockId}`);
  }

  const [sourceBlock] = reindexedBlocks.splice(sourceIndex, 1);

  if (!sourceBlock) {
    throw new Error(`Block not found: ${blockId}`);
  }

  reindexedBlocks.splice(nextIndex, 0, { ...sourceBlock, order: nextIndex });

  return reindexBlocks(reindexedBlocks);
}

export function setBlockCollapsed(block: BlockModel, isCollapsed: boolean): BlockModel {
  return {
    ...block,
    isCollapsed,
  };
}

export function createAction(input: CreateActionInput): ActionModel {
  assertActionType(input.type);
  assertScope(input.scope);
  assertNonEmpty(input.name, "Action name");
  const allowedScopes = input.allowedScopes ? normalizeAllowedScopes(input.allowedScopes) : undefined;
  if (allowedScopes && !allowedScopes.includes(input.scope)) {
    throw new Error("Action scope must be included in allowed scopes.");
  }

  const promptTemplate = input.promptTemplate?.trim();
  if (input.type === "custom" && !promptTemplate) {
    throw new Error("Custom actions require a non-empty prompt template.");
  }

  return {
    id: input.id ?? createId("action"),
    name: input.name.trim(),
    type: input.type,
    scope: input.scope,
    allowedScopes,
    description: input.description?.trim() || undefined,
    promptTemplate,
  };
}

export function createSuggestion(input: CreateSuggestionInput): SuggestionOutputModel {
  assertScope(input.scope);
  assertNonEmpty(input.actionId, "Action id");
  assertStakeholderPersona(input.stakeholderPersona);

  const now = toIsoNow();

  return {
    id: input.id ?? createId("suggestion"),
    sourceBlockId: input.sourceBlock.id,
    sourceBlockSnapshot: snapshotBlock(input.sourceBlock),
    actionId: input.actionId,
    scope: input.scope,
    stakeholderPersona: input.stakeholderPersona,
    status: "loading",
    isCollapsed: false,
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

export function setSuggestionCollapsed(suggestion: SuggestionOutputModel, isCollapsed: boolean): SuggestionOutputModel {
  if (suggestion.status === "dismissed") {
    throw new Error("Cannot collapse a dismissed suggestion.");
  }

  return {
    ...suggestion,
    isCollapsed,
    updatedAt: toIsoNow(),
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

function assertActionType(type: string): asserts type is ActionType {
  if (!ACTION_TYPES.includes(type as ActionType)) {
    throw new Error(`Invalid action type: ${type}`);
  }
}

function normalizeAllowedScopes(scopes: ActionScope[]): ActionScope[] {
  if (scopes.length === 0) {
    throw new Error("Allowed scopes must include at least one scope.");
  }

  const normalizedScopes = [...new Set(scopes)];
  for (const scope of normalizedScopes) {
    assertScope(scope);
  }

  return normalizedScopes;
}

function assertStakeholderPersona(persona?: string): asserts persona is StakeholderReviewPersona | undefined {
  if (!persona) {
    return;
  }

  if (!STAKEHOLDER_REVIEW_PERSONAS.includes(persona as StakeholderReviewPersona)) {
    throw new Error(`Invalid stakeholder persona: ${persona}`);
  }
}

function assertOrder(order: number): void {
  if (!Number.isInteger(order) || order < 0) {
    throw new Error(`Block order must be a non-negative integer. Received: ${order}`);
  }
}

function assertInsertIndex(index: number, maxLength: number): void {
  if (!Number.isInteger(index) || index < 0 || index > maxLength) {
    throw new Error(`Block index must be between 0 and ${maxLength}. Received: ${index}`);
  }
}

function assertAtLeastTwoBlocks(blockCount: number): void {
  if (blockCount <= 1) {
    throw new Error("Cannot remove the final block.");
  }
}

function assertNonEmpty(value: string, fieldName: string): void {
  if (!value.trim()) {
    throw new Error(`${fieldName} must be non-empty.`);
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
