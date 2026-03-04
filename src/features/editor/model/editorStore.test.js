/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from "vitest";
import { createBlock, createDocument } from "./documentModels";
import { EDITOR_DOCUMENT_STORAGE_KEY } from "./documentStorage";
import { resetEditorStoreForTests, useEditorStore } from "./editorStore";
function resetEditorStore() {
    const document = createDocument({
        title: "Untitled Spec",
        blocks: [createBlock({ id: "intro", order: 0, title: "Introduction" })],
    });
    resetEditorStoreForTests({
        documents: [document],
        activeDocumentId: document.id,
    });
}
describe("editorStore", () => {
    beforeEach(() => {
        installMockLocalStorage();
        resetEditorStore();
    });
    it("updates title and markdown for a block", () => {
        useEditorStore.getState().updateBlockTitle("intro", "Overview");
        useEditorStore.getState().updateBlockMarkdown("intro", "# Overview");
        const { blocks } = useEditorStore.getState().document;
        expect(blocks[0]?.title).toBe("Overview");
        expect(blocks[0]?.markdown).toBe("# Overview");
    });
    it("adds, duplicates, and reorders blocks", () => {
        useEditorStore.getState().addBlock("intro");
        let blocks = useEditorStore.getState().document.blocks;
        expect(blocks).toHaveLength(2);
        expect(blocks.map((block) => block.order)).toEqual([0, 1]);
        const secondBlockId = blocks[1]?.id;
        expect(secondBlockId).toBeTruthy();
        useEditorStore.getState().updateBlockTitle(secondBlockId, "Functional Requirements");
        useEditorStore.getState().duplicateBlock(secondBlockId);
        useEditorStore.getState().moveBlockUp(secondBlockId);
        blocks = useEditorStore.getState().document.blocks;
        expect(blocks).toHaveLength(3);
        expect(blocks[0]?.id).toBe(secondBlockId);
        expect(blocks.map((block) => block.order)).toEqual([0, 1, 2]);
    });
    it("supports direct index reordering and persisted collapse state", () => {
        useEditorStore.getState().addBlock("intro");
        useEditorStore.getState().addBlock();
        let blocks = useEditorStore.getState().document.blocks;
        const firstId = blocks[0]?.id;
        const middleId = blocks[1]?.id;
        const lastId = blocks[2]?.id;
        expect(firstId).toBeTruthy();
        expect(middleId).toBeTruthy();
        expect(lastId).toBeTruthy();
        useEditorStore.getState().moveBlockToIndex(firstId, 2);
        useEditorStore.getState().setBlockCollapsed(lastId, true);
        blocks = useEditorStore.getState().document.blocks;
        expect(blocks.map((block) => block.id)).toEqual([middleId, lastId, firstId]);
        expect(blocks[1]?.isCollapsed).toBe(true);
    });
    it("captures invalid operations as errors", () => {
        useEditorStore.getState().deleteBlock("intro");
        expect(useEditorStore.getState().lastError).toMatch(/final block/);
        useEditorStore.getState().clearError();
        expect(useEditorStore.getState().lastError).toBeUndefined();
    });
    it("persists collapse state and direct index reordering", () => {
        useEditorStore.getState().addBlock("intro");
        const secondBlockId = useEditorStore.getState().document.blocks[1]?.id;
        expect(secondBlockId).toBeTruthy();
        useEditorStore.getState().setBlockCollapsed("intro", true);
        useEditorStore.getState().moveBlockToIndex(secondBlockId, 0);
        const { blocks } = useEditorStore.getState().document;
        expect(blocks[0]?.id).toBe(secondBlockId);
        expect(blocks[1]?.id).toBe("intro");
        expect(blocks[1]?.isCollapsed).toBe(true);
        expect(blocks.map((block) => block.order)).toEqual([0, 1]);
    });
    it("stores selected AI action target with scope", () => {
        useEditorStore.getState().queueActionTarget({
            blockId: "intro",
            actionId: "gap-hunter",
            scope: "block",
        });
        expect(useEditorStore.getState().pendingActionTarget).toEqual({
            blockId: "intro",
            actionId: "gap-hunter",
            scope: "block",
        });
        useEditorStore.getState().clearPendingActionTarget();
        expect(useEditorStore.getState().pendingActionTarget).toBeUndefined();
    });
    it("rejects suggestion runs when selected scope is not allowed for the action", () => {
        useEditorStore.getState().createSuggestionRun({
            blockId: "intro",
            actionId: "ambiguity-destroyer",
            scope: "document",
        });
        expect(useEditorStore.getState().lastError).toMatch(/does not allow "document" scope/);
        expect(useEditorStore.getState().document.suggestions).toHaveLength(0);
    });
    it("requires persona for stakeholder review and stores it when provided", () => {
        useEditorStore.getState().createSuggestionRun({
            blockId: "intro",
            actionId: "stakeholder-review",
            scope: "document",
        });
        expect(useEditorStore.getState().lastError).toMatch(/requires selecting a persona/);
        const suggestionId = useEditorStore.getState().createSuggestionRun({
            blockId: "intro",
            actionId: "stakeholder-review",
            scope: "document",
            stakeholderPersona: "Security Engineer",
        });
        expect(suggestionId).toBeTruthy();
        const suggestion = useEditorStore.getState().document.suggestions.find((candidate) => candidate.id === suggestionId);
        expect(suggestion?.stakeholderPersona).toBe("Security Engineer");
    });
    it("creates and updates suggestion outputs without mutating source blocks", () => {
        const suggestionId = useEditorStore.getState().createSuggestionRun({
            blockId: "intro",
            actionId: "gap-hunter",
            scope: "block",
        });
        expect(suggestionId).toBeTruthy();
        const createdSuggestion = useEditorStore.getState().document.suggestions[0];
        expect(createdSuggestion?.status).toBe("loading");
        expect(createdSuggestion?.sourceBlockSnapshot.markdown).toBe("");
        useEditorStore.getState().updateBlockMarkdown("intro", "Updated block content");
        useEditorStore.getState().completeSuggestionRun(suggestionId, "Suggested output");
        useEditorStore.getState().setSuggestionPanelCollapsed(suggestionId, true);
        const updatedSuggestion = useEditorStore.getState().document.suggestions[0];
        expect(updatedSuggestion?.status).toBe("ready");
        expect(updatedSuggestion?.outputMarkdown).toBe("Suggested output");
        expect(updatedSuggestion?.isCollapsed).toBe(true);
        expect(updatedSuggestion?.sourceBlockSnapshot.markdown).toBe("");
    });
    it("supports multiple suggestions per block and dismisses independently", () => {
        const firstId = useEditorStore.getState().createSuggestionRun({
            blockId: "intro",
            actionId: "gap-hunter",
            scope: "block",
        });
        const secondId = useEditorStore.getState().createSuggestionRun({
            blockId: "intro",
            actionId: "consistency-check",
            scope: "document",
        });
        useEditorStore.getState().completeSuggestionRun(firstId, "First");
        useEditorStore.getState().failSuggestionRun(secondId, "Rate limited");
        useEditorStore.getState().dismissSuggestionRun(firstId);
        const suggestions = useEditorStore.getState().document.suggestions;
        expect(suggestions).toHaveLength(2);
        expect(suggestions.find((suggestion) => suggestion.id === firstId)?.status).toBe("dismissed");
        expect(suggestions.find((suggestion) => suggestion.id === secondId)?.status).toBe("error");
    });
    it("removes block suggestions when the source block is deleted", () => {
        useEditorStore.getState().addBlock("intro");
        const secondBlockId = useEditorStore.getState().document.blocks[1]?.id;
        expect(secondBlockId).toBeTruthy();
        useEditorStore.getState().createSuggestionRun({
            blockId: "intro",
            actionId: "gap-hunter",
            scope: "block",
        });
        useEditorStore.getState().createSuggestionRun({
            blockId: secondBlockId,
            actionId: "scenario-expander",
            scope: "block",
        });
        useEditorStore.getState().deleteBlock(secondBlockId);
        expect(useEditorStore.getState().document.suggestions).toHaveLength(1);
        expect(useEditorStore.getState().document.suggestions[0]?.sourceBlockId).toBe("intro");
    });
    it("autosaves workspace state in localStorage on edits", () => {
        useEditorStore.getState().updateBlockMarkdown("intro", "Persisted content");
        const raw = window.localStorage.getItem(EDITOR_DOCUMENT_STORAGE_KEY);
        expect(raw).toBeTruthy();
        const parsed = JSON.parse(raw ?? "{}");
        expect(parsed.documents?.[0]?.blocks?.[0]?.markdown).toBe("Persisted content");
    });
    it("creates and switches between multiple documents", () => {
        const sourceDocumentId = useEditorStore.getState().activeDocumentId;
        useEditorStore.getState().createDocument("Architecture Spec");
        const stateAfterCreate = useEditorStore.getState();
        const secondDocumentId = stateAfterCreate.activeDocumentId;
        expect(stateAfterCreate.documents).toHaveLength(2);
        expect(stateAfterCreate.document.title).toBe("Architecture Spec");
        useEditorStore.getState().updateBlockTitle(stateAfterCreate.document.blocks[0].id, "System Overview");
        useEditorStore.getState().switchDocument(sourceDocumentId);
        expect(useEditorStore.getState().document.id).toBe(sourceDocumentId);
        useEditorStore.getState().switchDocument(secondDocumentId);
        expect(useEditorStore.getState().document.blocks[0]?.title).toBe("System Overview");
    });
});
function installMockLocalStorage() {
    const values = new Map();
    Object.defineProperty(window, "localStorage", {
        configurable: true,
        value: {
            getItem: (key) => values.get(key) ?? null,
            setItem: (key, value) => {
                values.set(key, String(value));
            },
            removeItem: (key) => {
                values.delete(key);
            },
            clear: () => {
                values.clear();
            },
        },
    });
}
