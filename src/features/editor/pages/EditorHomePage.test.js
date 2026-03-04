import { jsx as _jsx } from "react/jsx-runtime";
/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createBlock, createDocument } from "../model";
import { resetEditorStoreForTests, useEditorStore } from "../model/editorStore";
import { EditorHomePage } from "./EditorHomePage";
function resetEditorStore() {
    const document = createDocument({
        title: "Untitled Spec",
        blocks: [
            createBlock({ id: "intro", order: 0, title: "Introduction", markdown: "Top level overview" }),
            createBlock({ id: "details", order: 1, title: "Details", markdown: "Detailed requirements" }),
        ],
    });
    resetEditorStoreForTests({
        documents: [document],
        activeDocumentId: document.id,
    });
}
function createDataTransfer() {
    const values = new Map();
    return {
        dropEffect: "move",
        effectAllowed: "move",
        files: [],
        items: [],
        types: [],
        clearData: (type) => {
            if (type) {
                values.delete(type);
                return;
            }
            values.clear();
        },
        getData: (type) => values.get(type) ?? "",
        setData: (type, data) => {
            values.set(type, data);
        },
        setDragImage: () => undefined,
    };
}
describe("EditorHomePage", () => {
    beforeEach(() => {
        resetEditorStore();
    });
    afterEach(() => {
        cleanup();
    });
    it("collapses a block to title-only view and expands it back", () => {
        render(_jsx(EditorHomePage, {}));
        expect(screen.getByLabelText("Block 1 title")).toBeInTheDocument();
        expect(screen.getByLabelText("Block 1 markdown")).toBeInTheDocument();
        fireEvent.click(screen.getAllByRole("button", { name: "Collapse" })[0]);
        expect(screen.queryByLabelText("Block 1 title")).not.toBeInTheDocument();
        expect(screen.queryByLabelText("Block 1 markdown")).not.toBeInTheDocument();
        expect(screen.getByText("Introduction")).toBeInTheDocument();
        expect(useEditorStore.getState().document.blocks[0]?.isCollapsed).toBe(true);
        fireEvent.click(screen.getAllByRole("button", { name: "Expand" })[0]);
        expect(screen.getByLabelText("Block 1 title")).toBeInTheDocument();
        expect(screen.getByLabelText("Block 1 markdown")).toBeInTheDocument();
        expect(useEditorStore.getState().document.blocks[0]?.isCollapsed).toBe(false);
    });
    it("reorders blocks with drag and drop", () => {
        render(_jsx(EditorHomePage, {}));
        const dragHandle = screen.getByLabelText("Drag block 2 to reorder");
        const targetContainer = screen.getByLabelText("Block 1 container");
        const dataTransfer = createDataTransfer();
        fireEvent.dragStart(dragHandle, { dataTransfer });
        fireEvent.dragOver(targetContainer, { dataTransfer });
        fireEvent.drop(targetContainer, { dataTransfer });
        fireEvent.dragEnd(dragHandle, { dataTransfer });
        const orderedBlockIds = useEditorStore.getState().document.blocks.map((block) => block.id);
        expect(orderedBlockIds).toEqual(["details", "intro"]);
        expect(useEditorStore.getState().document.blocks.map((block) => block.order)).toEqual([0, 1]);
    });
});
describe("EditorHomePage AI between-block trigger", () => {
    afterEach(() => {
        cleanup();
    });
    beforeEach(() => {
        const document = createDocument({
            title: "Spec",
            blocks: [
                createBlock({ id: "block_1", order: 0, title: "Intro", markdown: "Intro content" }),
                createBlock({ id: "block_2", order: 1, title: "Scope", markdown: "Scope content" }),
            ],
        });
        resetEditorStoreForTests({
            documents: [document],
            activeDocumentId: document.id,
        });
    });
    it("opens the action dropdown and visually labels document-scoped actions", () => {
        render(_jsx(EditorHomePage, {}));
        fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
        expect(screen.getByRole("menu")).toBeInTheDocument();
        expect(screen.getByText("Stakeholder Review")).toBeInTheDocument();
        expect(screen.getByRole("combobox", { name: "Select stakeholder persona" })).toBeInTheDocument();
        expect(screen.getAllByText(/Document|Doc Opt-In/, { selector: "span" })).toHaveLength(3);
    });
    it("wires selected action to the block represented by the clicked trigger", () => {
        render(_jsx(EditorHomePage, {}));
        fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
        fireEvent.click(screen.getByRole("menuitem", { name: /Gap Hunter/i }));
        expect(useEditorStore.getState().pendingActionTarget).toEqual({
            blockId: "block_1",
            actionId: "gap-hunter",
            scope: "block",
        });
    });
    it("runs actions with explicit document scope when selected", () => {
        render(_jsx(EditorHomePage, {}));
        fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
        fireEvent.click(screen.getByRole("button", { name: "Select document scope" }));
        fireEvent.click(screen.getByRole("menuitem", { name: /Gap Hunter/i }));
        expect(useEditorStore.getState().pendingActionTarget).toEqual({
            blockId: "block_1",
            actionId: "gap-hunter",
            scope: "document",
        });
    });
    it("disables actions that do not allow the selected scope", () => {
        render(_jsx(EditorHomePage, {}));
        fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
        fireEvent.click(screen.getByRole("button", { name: "Select document scope" }));
        const ambiguityItem = screen.getByRole("menuitem", { name: /Ambiguity Destroyer/i });
        expect(ambiguityItem).toBeDisabled();
    });
    it("passes selected stakeholder persona to stakeholder review action", () => {
        render(_jsx(EditorHomePage, {}));
        fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
        fireEvent.click(screen.getByRole("button", { name: "Select document scope" }));
        fireEvent.change(screen.getByRole("combobox", { name: "Select stakeholder persona" }), {
            target: { value: "Security Engineer" },
        });
        fireEvent.click(screen.getByRole("menuitem", { name: /Stakeholder Review/i }));
        expect(useEditorStore.getState().pendingActionTarget).toEqual({
            blockId: "block_1",
            actionId: "stakeholder-review",
            scope: "document",
            stakeholderPersona: "Security Engineer",
        });
    });
    it("renders suggestion lifecycle with loading, copy-all, collapse, and dismiss controls", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(window.navigator, "clipboard", {
            configurable: true,
            value: { writeText },
        });
        render(_jsx(EditorHomePage, {}));
        fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
        fireEvent.click(screen.getByRole("menuitem", { name: /Gap Hunter/i }));
        expect(screen.getByText("Generating suggestion output...")).toBeInTheDocument();
        await waitFor(() => expect(screen.getByRole("button", { name: "Copy all from suggestion 1 for block 1" })).toBeEnabled());
        fireEvent.click(screen.getByRole("button", { name: "Copy all from suggestion 1 for block 1" }));
        await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
        expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Gap Hunter Suggestions"));
        fireEvent.click(screen.getByRole("button", { name: "Toggle suggestion 1 for block 1" }));
        expect(screen.queryByText("Gap Hunter Suggestions")).not.toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Toggle suggestion 1 for block 1" }));
        expect(screen.getByText("Gap Hunter Suggestions")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Dismiss suggestion 1 for block 1" }));
        expect(screen.queryByLabelText("Suggestion 1 for block 1")).not.toBeInTheDocument();
        expect(useEditorStore.getState().document.suggestions[0]?.status).toBe("dismissed");
    });
    it("keeps multiple suggestion outputs for the same block", async () => {
        render(_jsx(EditorHomePage, {}));
        fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
        fireEvent.click(screen.getByRole("menuitem", { name: /Gap Hunter/i }));
        fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
        fireEvent.click(screen.getByRole("menuitem", { name: /Scenario Expander/i }));
        await waitFor(() => expect(screen.getAllByRole("button", {
            name: /Copy all from suggestion \d for block 1/,
        })).toHaveLength(2));
        expect(screen.getByLabelText("Suggestion 1 for block 1")).toBeInTheDocument();
        expect(screen.getByLabelText("Suggestion 2 for block 1")).toBeInTheDocument();
        expect(useEditorStore.getState().document.suggestions).toHaveLength(2);
    });
});
