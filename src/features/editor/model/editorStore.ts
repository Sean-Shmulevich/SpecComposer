import { create } from "zustand";

import {
  appendBlock,
  completeSuggestion,
  createBlock,
  createDocument,
  createSuggestion,
  dismissSuggestion,
  duplicateBlockById,
  failSuggestion,
  insertBlockAt,
  moveBlockDownById,
  moveBlockToIndexById,
  moveBlockUpById,
  removeBlockById,
  setBlockCollapsed,
  setSuggestionCollapsed,
  updateBlockMarkdown,
  updateBlockTitle,
  type BlockModel,
  type DocumentModel,
  type StakeholderReviewPersona,
  type SuggestionOutputModel,
} from "./documentModels";
import type { ActionScope } from "./documentModels";
import { PREDEFINED_AI_ACTIONS, assertActionScopeAllowed, isStakeholderReviewAction } from "./actionCatalog";

export type ActionTriggerTarget = {
  blockId: string;
  actionId: string;
  scope: ActionScope;
  stakeholderPersona?: StakeholderReviewPersona;
};

type EditorState = {
  document: DocumentModel;
  lastError?: string;
  pendingActionTarget?: ActionTriggerTarget;
  updateBlockTitle: (blockId: string, title: string) => void;
  updateBlockMarkdown: (blockId: string, markdown: string) => void;
  addBlock: (afterBlockId?: string) => void;
  deleteBlock: (blockId: string) => void;
  duplicateBlock: (blockId: string) => void;
  moveBlockUp: (blockId: string) => void;
  moveBlockDown: (blockId: string) => void;
  moveBlockToIndex: (blockId: string, nextIndex: number) => void;
  setBlockCollapsed: (blockId: string, isCollapsed: boolean) => void;
  createSuggestionRun: (target: ActionTriggerTarget) => string | undefined;
  completeSuggestionRun: (suggestionId: string, outputMarkdown: string) => void;
  failSuggestionRun: (suggestionId: string, errorMessage: string) => void;
  setSuggestionPanelCollapsed: (suggestionId: string, isCollapsed: boolean) => void;
  dismissSuggestionRun: (suggestionId: string) => void;
  queueActionTarget: (target: ActionTriggerTarget) => void;
  clearPendingActionTarget: () => void;
  clearError: () => void;
};

export function createInitialEditorDocument(): DocumentModel {
  return createDocument({
    title: "Untitled Spec",
    blocks: [createBlock({ order: 0, title: "Introduction" })],
  });
}

export const useEditorStore = create<EditorState>((set) => ({
  document: createInitialEditorDocument(),
  lastError: undefined,
  pendingActionTarget: undefined,
  updateBlockTitle: (blockId, title) => {
    set((state) => {
      try {
        return {
          document: updateDocumentBlock(state.document, blockId, (block) => updateBlockTitle(block, title)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  updateBlockMarkdown: (blockId, markdown) => {
    set((state) => {
      try {
        return {
          document: updateDocumentBlock(state.document, blockId, (block) => updateBlockMarkdown(block, markdown)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  addBlock: (afterBlockId) => {
    set((state) => {
      try {
        const nextBlocks = afterBlockId ? insertBlockAfter(state.document.blocks, afterBlockId) : appendBlock(state.document.blocks);

        return {
          document: withUpdatedBlocks(state.document, nextBlocks),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  deleteBlock: (blockId) => {
    set((state) => {
      try {
        const nextBlocks = removeBlockById(state.document.blocks, blockId);
        const nextSuggestions = state.document.suggestions.filter((suggestion) => suggestion.sourceBlockId !== blockId);

        return {
          document: withUpdatedDocumentContent(state.document, nextBlocks, nextSuggestions),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  duplicateBlock: (blockId) => {
    set((state) => {
      try {
        return {
          document: withUpdatedBlocks(state.document, duplicateBlockById(state.document.blocks, blockId)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  moveBlockUp: (blockId) => {
    set((state) => {
      try {
        return {
          document: withUpdatedBlocks(state.document, moveBlockUpById(state.document.blocks, blockId)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  moveBlockDown: (blockId) => {
    set((state) => {
      try {
        return {
          document: withUpdatedBlocks(state.document, moveBlockDownById(state.document.blocks, blockId)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  moveBlockToIndex: (blockId, nextIndex) => {
    set((state) => {
      try {
        return {
          document: withUpdatedBlocks(state.document, moveBlockToIndexById(state.document.blocks, blockId, nextIndex)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  setBlockCollapsed: (blockId, isCollapsed) => {
    set((state) => {
      try {
        return {
          document: updateDocumentBlock(state.document, blockId, (block) => setBlockCollapsed(block, isCollapsed)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  createSuggestionRun: (target) => {
    let createdSuggestionId: string | undefined;

    set((state) => {
      try {
        assertBlockExists(state.document, target.blockId);
        const action = getActionById(target.actionId, state.document);
        assertActionScopeAllowed(action, target.scope);
        if (isStakeholderReviewAction(action) && !target.stakeholderPersona) {
          throw new Error("Stakeholder Review requires selecting a persona.");
        }
        const sourceBlock = getBlockById(state.document, target.blockId);
        const suggestion = createSuggestion({
          sourceBlock,
          actionId: target.actionId,
          scope: target.scope,
          stakeholderPersona: target.stakeholderPersona,
        });
        createdSuggestionId = suggestion.id;

        return {
          document: withUpdatedSuggestions(state.document, [...state.document.suggestions, suggestion]),
          pendingActionTarget: target,
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });

    return createdSuggestionId;
  },
  completeSuggestionRun: (suggestionId, outputMarkdown) => {
    set((state) => {
      try {
        return {
          document: updateDocumentSuggestion(state.document, suggestionId, (suggestion) => completeSuggestion(suggestion, outputMarkdown)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  failSuggestionRun: (suggestionId, errorMessage) => {
    set((state) => {
      try {
        return {
          document: updateDocumentSuggestion(state.document, suggestionId, (suggestion) => failSuggestion(suggestion, errorMessage)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  setSuggestionPanelCollapsed: (suggestionId, isCollapsed) => {
    set((state) => {
      try {
        return {
          document: updateDocumentSuggestion(state.document, suggestionId, (suggestion) => setSuggestionCollapsed(suggestion, isCollapsed)),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  dismissSuggestionRun: (suggestionId) => {
    set((state) => {
      try {
        return {
          document: updateDocumentSuggestion(state.document, suggestionId, dismissSuggestion),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  queueActionTarget: (target) => {
    set((state) => {
      try {
        assertBlockExists(state.document, target.blockId);
        const action = getActionById(target.actionId, state.document);
        assertActionScopeAllowed(action, target.scope);
        if (isStakeholderReviewAction(action) && !target.stakeholderPersona) {
          throw new Error("Stakeholder Review requires selecting a persona.");
        }

        return {
          pendingActionTarget: target,
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
  },
  clearPendingActionTarget: () => {
    set({ pendingActionTarget: undefined });
  },
  clearError: () => {
    set({ lastError: undefined });
  },
}));

function updateDocumentBlock(document: DocumentModel, blockId: string, updater: (block: BlockModel) => BlockModel): DocumentModel {
  const blockIndex = document.blocks.findIndex((block) => block.id === blockId);

  if (blockIndex < 0) {
    throw new Error(`Block not found: ${blockId}`);
  }

  const nextBlocks = [...document.blocks];
  const sourceBlock = nextBlocks[blockIndex];

  if (!sourceBlock) {
    throw new Error(`Block not found: ${blockId}`);
  }

  nextBlocks[blockIndex] = updater(sourceBlock);

  return withUpdatedBlocks(document, nextBlocks);
}

function insertBlockAfter(blocks: BlockModel[], blockId: string): BlockModel[] {
  const sourceBlock = blocks.find((block) => block.id === blockId);

  if (!sourceBlock) {
    throw new Error(`Block not found: ${blockId}`);
  }

  return insertBlockAt(blocks, sourceBlock.order + 1);
}

function getBlockById(document: DocumentModel, blockId: string): BlockModel {
  const targetBlock = document.blocks.find((block) => block.id === blockId);
  if (!targetBlock) {
    throw new Error(`Block not found: ${blockId}`);
  }
  return targetBlock;
}

function updateDocumentSuggestion(
  document: DocumentModel,
  suggestionId: string,
  updater: (suggestion: SuggestionOutputModel) => SuggestionOutputModel,
): DocumentModel {
  const suggestionIndex = document.suggestions.findIndex((suggestion) => suggestion.id === suggestionId);

  if (suggestionIndex < 0) {
    throw new Error(`Suggestion not found: ${suggestionId}`);
  }

  const nextSuggestions = [...document.suggestions];
  const sourceSuggestion = nextSuggestions[suggestionIndex];

  if (!sourceSuggestion) {
    throw new Error(`Suggestion not found: ${suggestionId}`);
  }

  nextSuggestions[suggestionIndex] = updater(sourceSuggestion);

  return withUpdatedSuggestions(document, nextSuggestions);
}

function assertBlockExists(document: DocumentModel, blockId: string): void {
  const hasTargetBlock = document.blocks.some((block) => block.id === blockId);

  if (!hasTargetBlock) {
    throw new Error(`Block not found: ${blockId}`);
  }
}

function getActionById(actionId: string, document: DocumentModel) {
  const action = [...PREDEFINED_AI_ACTIONS, ...document.customActions].find((candidate) => candidate.id === actionId);
  if (!action) {
    throw new Error(`Action not found: ${actionId}`);
  }

  return action;
}

function withUpdatedBlocks(document: DocumentModel, blocks: BlockModel[]): DocumentModel {
  return {
    ...document,
    blocks,
    updatedAt: new Date().toISOString(),
  };
}

function withUpdatedSuggestions(document: DocumentModel, suggestions: SuggestionOutputModel[]): DocumentModel {
  return {
    ...document,
    suggestions,
    updatedAt: new Date().toISOString(),
  };
}

function withUpdatedDocumentContent(document: DocumentModel, blocks: BlockModel[], suggestions: SuggestionOutputModel[]): DocumentModel {
  return {
    ...document,
    blocks,
    suggestions,
    updatedAt: new Date().toISOString(),
  };
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unexpected editor error.";
}
