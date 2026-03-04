import { create } from "zustand";
import { appendBlock, completeSuggestion, createBlock, createDocument, createSuggestion, dismissSuggestion, duplicateBlockById, failSuggestion, insertBlockAt, moveBlockDownById, moveBlockToIndexById, moveBlockUpById, removeBlockById, setBlockCollapsed, setSuggestionCollapsed, updateBlockMarkdown, updateBlockTitle, } from "./documentModels";
import { PREDEFINED_AI_ACTIONS, assertActionScopeAllowed, isStakeholderReviewAction } from "./actionCatalog";
import { createDefaultEditorWorkspace, loadEditorWorkspaceFromStorage, saveEditorWorkspaceToStorage, } from "./documentStorage";
export function createInitialEditorDocument() {
    return createDocument({
        title: "Untitled Spec",
        blocks: [createBlock({ order: 0, title: "Introduction" })],
    });
}
const initialWorkspace = loadEditorWorkspaceFromStorage();
const initialDocument = resolveActiveDocument(initialWorkspace);
export const useEditorStore = create((set, get) => ({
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
            const nextDocument = {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
                return { lastError: toErrorMessage(error) };
            }
        });
        persistWorkspace(set, get);
    },
    createSuggestionRun: (target) => {
        let createdSuggestionId;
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
            }
            catch (error) {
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
export function resetEditorStoreForTests(snapshot) {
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
function updateDocumentBlock(document, blockId, updater) {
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
function insertBlockAfter(blocks, blockId) {
    const sourceBlock = blocks.find((block) => block.id === blockId);
    if (!sourceBlock) {
        throw new Error(`Block not found: ${blockId}`);
    }
    return insertBlockAt(blocks, sourceBlock.order + 1);
}
function getBlockById(document, blockId) {
    const targetBlock = document.blocks.find((block) => block.id === blockId);
    if (!targetBlock) {
        throw new Error(`Block not found: ${blockId}`);
    }
    return targetBlock;
}
function updateDocumentSuggestion(document, suggestionId, updater) {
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
function assertBlockExists(document, blockId) {
    const hasTargetBlock = document.blocks.some((block) => block.id === blockId);
    if (!hasTargetBlock) {
        throw new Error(`Block not found: ${blockId}`);
    }
}
function getActionById(actionId, document) {
    const action = [...PREDEFINED_AI_ACTIONS, ...document.customActions].find((candidate) => candidate.id === actionId);
    if (!action) {
        throw new Error(`Action not found: ${actionId}`);
    }
    return action;
}
function withUpdatedBlocks(document, blocks) {
    return {
        ...document,
        blocks,
        updatedAt: new Date().toISOString(),
    };
}
function withUpdatedSuggestions(document, suggestions) {
    return {
        ...document,
        suggestions,
        updatedAt: new Date().toISOString(),
    };
}
function withUpdatedDocumentContent(document, blocks, suggestions) {
    return {
        ...document,
        blocks,
        suggestions,
        updatedAt: new Date().toISOString(),
    };
}
function withUpdatedDocumentCollection(state, nextDocument) {
    const nextDocuments = replaceDocument(state.documents, nextDocument);
    const activeDocument = nextDocument.id === state.activeDocumentId ? nextDocument : nextDocuments.find((candidate) => candidate.id === state.activeDocumentId);
    return {
        documents: nextDocuments,
        document: activeDocument ?? nextDocument,
    };
}
function replaceDocument(documents, nextDocument) {
    const sourceIndex = documents.findIndex((document) => document.id === nextDocument.id);
    if (sourceIndex < 0) {
        return [...documents, nextDocument];
    }
    const nextDocuments = [...documents];
    nextDocuments[sourceIndex] = nextDocument;
    return nextDocuments;
}
function resolveActiveDocument(workspace) {
    const requestedDocument = workspace.documents.find((document) => document.id === workspace.activeDocumentId);
    if (requestedDocument) {
        return requestedDocument;
    }
    return workspace.documents[0] ?? createInitialEditorDocument();
}
function persistWorkspace(set, get) {
    try {
        const state = get();
        saveEditorWorkspaceToStorage({
            documents: state.documents,
            activeDocumentId: state.activeDocumentId,
        });
    }
    catch (error) {
        set({ lastError: `Unable to save changes locally: ${toErrorMessage(error)}` });
    }
}
function toErrorMessage(error) {
    if (error instanceof Error) {
        return error.message;
    }
    return "Unexpected editor error.";
}
