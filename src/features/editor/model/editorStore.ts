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
import {
  createDefaultEditorWorkspace,
  loadEditorWorkspaceFromStorage,
  saveEditorWorkspaceToStorage,
  type EditorWorkspaceSnapshot,
} from "./documentStorage";

export type ActionTriggerTarget = {
  blockId: string;
  actionId: string;
  scope: ActionScope;
  stakeholderPersona?: StakeholderReviewPersona;
};

type EditorState = {
  documents: DocumentModel[];
  activeDocumentId: string;
  document: DocumentModel;
  lastError?: string;
  pendingActionTarget?: ActionTriggerTarget;
  createDocument: (title?: string) => void;
  switchDocument: (documentId: string) => void;
  renameDocument: (documentId: string, title: string) => void;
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

const initialWorkspace = loadEditorWorkspaceFromStorage();
const initialDocument = resolveActiveDocument(initialWorkspace);

export const useEditorStore = create<EditorState>((set, get) => ({
  documents: initialWorkspace.documents,
  activeDocumentId: initialWorkspace.activeDocumentId,
  document: initialDocument,
  lastError: undefined,
  pendingActionTarget: undefined,
  createDocument: (title) => {
    set((state) => {
      const nextDocument = createDocument({
        title: title?.trim() || "Untitled Spec",
        blocks: [createBlock({ order: 0, title: "Introduction" })],
      });
      const nextDocuments = [...state.documents, nextDocument];

      return {
        documents: nextDocuments,
        activeDocumentId: nextDocument.id,
        document: nextDocument,
        pendingActionTarget: undefined,
        lastError: undefined,
      };
    });
    persistWorkspace(set, get);
  },
  switchDocument: (documentId) => {
    set((state) => {
      const targetDocument = state.documents.find((candidate) => candidate.id === documentId);
      if (!targetDocument) {
        return { lastError: `Document not found: ${documentId}` };
      }

      return {
        activeDocumentId: targetDocument.id,
        document: targetDocument,
        pendingActionTarget: undefined,
        lastError: undefined,
      };
    });
    persistWorkspace(set, get);
  },
  renameDocument: (documentId, title) => {
    set((state) => {
      const documentIndex = state.documents.findIndex((candidate) => candidate.id === documentId);

      if (documentIndex < 0) {
        return { lastError: `Document not found: ${documentId}` };
      }

      const sourceDocument = state.documents[documentIndex];
      if (!sourceDocument) {
        return { lastError: `Document not found: ${documentId}` };
      }

      const nextDocument: DocumentModel = {
        ...sourceDocument,
        title: title.trim() || "Untitled Spec",
        updatedAt: new Date().toISOString(),
      };
      const nextDocuments = [...state.documents];
      nextDocuments[documentIndex] = nextDocument;

      return {
        documents: nextDocuments,
        document: state.activeDocumentId === nextDocument.id ? nextDocument : state.document,
        lastError: undefined,
      };
    });
    persistWorkspace(set, get);
  },
  updateBlockTitle: (blockId, title) => {
    set((state) => {
      try {
        const nextDocument = updateDocumentBlock(state.document, blockId, (block) => updateBlockTitle(block, title));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  updateBlockMarkdown: (blockId, markdown) => {
    set((state) => {
      try {
        const nextDocument = updateDocumentBlock(state.document, blockId, (block) => updateBlockMarkdown(block, markdown));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  addBlock: (afterBlockId) => {
    set((state) => {
      try {
        const nextBlocks = afterBlockId ? insertBlockAfter(state.document.blocks, afterBlockId) : appendBlock(state.document.blocks);
        const nextDocument = withUpdatedBlocks(state.document, nextBlocks);

        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  deleteBlock: (blockId) => {
    set((state) => {
      try {
        const nextBlocks = removeBlockById(state.document.blocks, blockId);
        const nextSuggestions = state.document.suggestions.filter((suggestion) => suggestion.sourceBlockId !== blockId);
        const nextDocument = withUpdatedDocumentContent(state.document, nextBlocks, nextSuggestions);

        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  duplicateBlock: (blockId) => {
    set((state) => {
      try {
        const nextDocument = withUpdatedBlocks(state.document, duplicateBlockById(state.document.blocks, blockId));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  moveBlockUp: (blockId) => {
    set((state) => {
      try {
        const nextDocument = withUpdatedBlocks(state.document, moveBlockUpById(state.document.blocks, blockId));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  moveBlockDown: (blockId) => {
    set((state) => {
      try {
        const nextDocument = withUpdatedBlocks(state.document, moveBlockDownById(state.document.blocks, blockId));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  moveBlockToIndex: (blockId, nextIndex) => {
    set((state) => {
      try {
        const nextDocument = withUpdatedBlocks(state.document, moveBlockToIndexById(state.document.blocks, blockId, nextIndex));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  setBlockCollapsed: (blockId, isCollapsed) => {
    set((state) => {
      try {
        const nextDocument = updateDocumentBlock(state.document, blockId, (block) => setBlockCollapsed(block, isCollapsed));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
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
        const nextDocument = withUpdatedSuggestions(state.document, [...state.document.suggestions, suggestion]);

        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          pendingActionTarget: target,
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);

    return createdSuggestionId;
  },
  completeSuggestionRun: (suggestionId, outputMarkdown) => {
    set((state) => {
      try {
        const nextDocument = updateDocumentSuggestion(state.document, suggestionId, (suggestion) => completeSuggestion(suggestion, outputMarkdown));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  failSuggestionRun: (suggestionId, errorMessage) => {
    set((state) => {
      try {
        const nextDocument = updateDocumentSuggestion(state.document, suggestionId, (suggestion) => failSuggestion(suggestion, errorMessage));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  setSuggestionPanelCollapsed: (suggestionId, isCollapsed) => {
    set((state) => {
      try {
        const nextDocument = updateDocumentSuggestion(state.document, suggestionId, (suggestion) => setSuggestionCollapsed(suggestion, isCollapsed));
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
  },
  dismissSuggestionRun: (suggestionId) => {
    set((state) => {
      try {
        const nextDocument = updateDocumentSuggestion(state.document, suggestionId, dismissSuggestion);
        return {
          ...withUpdatedDocumentCollection(state, nextDocument),
          lastError: undefined,
        };
      } catch (error) {
        return { lastError: toErrorMessage(error) };
      }
    });
    persistWorkspace(set, get);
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

export function resetEditorStoreForTests(snapshot?: EditorWorkspaceSnapshot): void {
  const workspace = snapshot ?? createDefaultEditorWorkspace();
  const document = resolveActiveDocument(workspace);

  useEditorStore.setState({
    documents: workspace.documents,
    activeDocumentId: workspace.activeDocumentId,
    document,
    lastError: undefined,
    pendingActionTarget: undefined,
  });
}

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

function withUpdatedDocumentCollection(
  state: Pick<EditorState, "documents" | "activeDocumentId" | "document">,
  nextDocument: DocumentModel,
): Pick<EditorState, "documents" | "document"> {
  const nextDocuments = replaceDocument(state.documents, nextDocument);
  const activeDocument =
    nextDocument.id === state.activeDocumentId ? nextDocument : nextDocuments.find((candidate) => candidate.id === state.activeDocumentId);

  return {
    documents: nextDocuments,
    document: activeDocument ?? nextDocument,
  };
}

function replaceDocument(documents: DocumentModel[], nextDocument: DocumentModel): DocumentModel[] {
  const sourceIndex = documents.findIndex((document) => document.id === nextDocument.id);

  if (sourceIndex < 0) {
    return [...documents, nextDocument];
  }

  const nextDocuments = [...documents];
  nextDocuments[sourceIndex] = nextDocument;
  return nextDocuments;
}

function resolveActiveDocument(workspace: EditorWorkspaceSnapshot): DocumentModel {
  const requestedDocument = workspace.documents.find((document) => document.id === workspace.activeDocumentId);
  if (requestedDocument) {
    return requestedDocument;
  }
  return workspace.documents[0] ?? createInitialEditorDocument();
}

function persistWorkspace(
  set: (partial: Partial<EditorState> | ((state: EditorState) => Partial<EditorState>), replace?: false) => void,
  get: () => EditorState,
): void {
  try {
    const state = get();
    saveEditorWorkspaceToStorage({
      documents: state.documents,
      activeDocumentId: state.activeDocumentId,
    });
  } catch (error) {
    set({ lastError: `Unable to save changes locally: ${toErrorMessage(error)}` });
  }
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unexpected editor error.";
}
