import { describe, expect, it } from "vitest";
import { appendBlock, completeSuggestion, createAction, createBlock, createDocument, createSuggestion, duplicateBlockById, dismissSuggestion, failSuggestion, insertBlockAt, moveBlockDownById, moveBlockToIndexById, moveBlockUpById, reindexBlocks, removeBlockById, setBlockCollapsed, setSuggestionCollapsed, updateBlockMarkdown, updateBlockTitle, } from "./documentModels";
describe("documentModels", () => {
    it("creates blocks with defaults", () => {
        const block = createBlock({ order: 0 });
        expect(block.title).toBe("Untitled Block");
        expect(block.markdown).toBe("");
        expect(block.isCollapsed).toBe(false);
        expect(block.order).toBe(0);
        expect(block.id.startsWith("block_")).toBe(true);
    });
    it("rejects invalid block order", () => {
        expect(() => createBlock({ order: -1 })).toThrow(/non-negative integer/);
        expect(() => createBlock({ order: 1.5 })).toThrow(/non-negative integer/);
    });
    it("reindexes blocks based on current order", () => {
        const blocks = [
            createBlock({ id: "b2", order: 2, title: "Second" }),
            createBlock({ id: "b0", order: 0, title: "First" }),
            createBlock({ id: "b1", order: 1, title: "Middle" }),
        ];
        const reindexed = reindexBlocks(blocks);
        expect(reindexed.map((block) => block.id)).toEqual(["b0", "b1", "b2"]);
        expect(reindexed.map((block) => block.order)).toEqual([0, 1, 2]);
    });
    it("creates document with default title and reindexed blocks", () => {
        const doc = createDocument({ blocks: [createBlock({ id: "b", order: 3 })] });
        expect(doc.title).toBe("Untitled Spec");
        expect(doc.blocks[0]?.order).toBe(0);
        expect(doc.id.startsWith("doc_")).toBe(true);
        expect(doc.suggestions).toEqual([]);
    });
    it("captures source block snapshot for non-destructive suggestion output", () => {
        const block = createBlock({ id: "block_1", title: "Scope", markdown: "Original", order: 0 });
        const suggestion = createSuggestion({
            sourceBlock: block,
            actionId: "gap-hunter",
            scope: "block",
        });
        block.markdown = "Mutated content";
        expect(suggestion.status).toBe("loading");
        expect(suggestion.isCollapsed).toBe(false);
        expect(suggestion.sourceBlockSnapshot.markdown).toBe("Original");
    });
    it("supports suggestion lifecycle transitions", () => {
        const block = createBlock({ order: 0 });
        const loading = createSuggestion({
            sourceBlock: block,
            actionId: "consistency-check",
            scope: "document",
        });
        const ready = completeSuggestion(loading, "Refined output");
        expect(ready.status).toBe("ready");
        expect(ready.outputMarkdown).toBe("Refined output");
        const dismissed = dismissSuggestion(ready);
        expect(dismissed.status).toBe("dismissed");
        expect(dismissed.dismissedAt).toBeTruthy();
    });
    it("captures errors and blocks invalid transitions", () => {
        const block = createBlock({ order: 0 });
        const loading = createSuggestion({
            sourceBlock: block,
            actionId: "ambiguity-destroyer",
            scope: "block",
        });
        const errored = failSuggestion(loading, "Rate limit");
        expect(errored.status).toBe("error");
        expect(errored.errorMessage).toBe("Rate limit");
        expect(() => completeSuggestion(errored, "Should fail")).toThrow(/Cannot transition suggestion/);
        const dismissed = dismissSuggestion(errored);
        expect(() => dismissSuggestion(dismissed)).toThrow(/Cannot transition suggestion/);
    });
    it("sets block collapsed state", () => {
        const block = createBlock({ order: 0, isCollapsed: false });
        const collapsedBlock = setBlockCollapsed(block, true);
        expect(collapsedBlock.isCollapsed).toBe(true);
        expect(collapsedBlock.id).toBe(block.id);
        expect(collapsedBlock.title).toBe(block.title);
        expect(collapsedBlock.markdown).toBe(block.markdown);
        expect(collapsedBlock.order).toBe(block.order);
        const uncollapsedBlock = setBlockCollapsed(collapsedBlock, false);
        expect(uncollapsedBlock.isCollapsed).toBe(false);
    });
    it("updates block title and markdown", () => {
        const block = createBlock({ order: 0, title: "Initial", markdown: "Before" });
        const updatedTitle = updateBlockTitle(block, "  Refined title  ");
        const updatedMarkdown = updateBlockMarkdown(updatedTitle, "After");
        expect(updatedTitle.title).toBe("Refined title");
        expect(updateBlockTitle(block, "   ").title).toBe("Untitled Block");
        expect(updatedMarkdown.markdown).toBe("After");
    });
    it("appends and inserts blocks", () => {
        const blocks = [createBlock({ id: "a", order: 0, title: "A" })];
        const appended = appendBlock(blocks, { title: "B" });
        expect(appended).toHaveLength(2);
        expect(appended[1]?.title).toBe("B");
        expect(appended.map((block) => block.order)).toEqual([0, 1]);
        const inserted = insertBlockAt(appended, 1, { title: "Between" });
        expect(inserted.map((block) => block.title)).toEqual(["A", "Between", "B"]);
        expect(inserted.map((block) => block.order)).toEqual([0, 1, 2]);
        expect(() => insertBlockAt(inserted, 4)).toThrow(/Block index/);
    });
    it("duplicates and removes blocks", () => {
        const blocks = [
            createBlock({ id: "a", order: 0, title: "A", markdown: "one" }),
            createBlock({ id: "b", order: 1, title: "B", markdown: "two" }),
        ];
        const duplicated = duplicateBlockById(blocks, "a");
        expect(duplicated).toHaveLength(3);
        expect(duplicated[1]?.title).toBe("A");
        expect(duplicated[1]?.markdown).toBe("one");
        expect(duplicated[1]?.id).not.toBe("a");
        const removed = removeBlockById(duplicated, "b");
        expect(removed.map((block) => block.id)).not.toContain("b");
        expect(() => removeBlockById([createBlock({ id: "solo", order: 0 })], "solo")).toThrow(/final block/);
        expect(() => duplicateBlockById(blocks, "missing")).toThrow(/Block not found/);
    });
    it("moves blocks up and down by one slot", () => {
        const blocks = [
            createBlock({ id: "a", order: 0 }),
            createBlock({ id: "b", order: 1 }),
            createBlock({ id: "c", order: 2 }),
        ];
        const movedUp = moveBlockUpById(blocks, "c");
        expect(movedUp.map((block) => block.id)).toEqual(["a", "c", "b"]);
        const movedDown = moveBlockDownById(blocks, "a");
        expect(movedDown.map((block) => block.id)).toEqual(["b", "a", "c"]);
        expect(moveBlockUpById(blocks, "a").map((block) => block.id)).toEqual(["a", "b", "c"]);
        expect(moveBlockDownById(blocks, "c").map((block) => block.id)).toEqual(["a", "b", "c"]);
        expect(() => moveBlockUpById(blocks, "missing")).toThrow(/Block not found/);
    });
    it("moves blocks to a specific index", () => {
        const blocks = [
            createBlock({ id: "a", order: 0 }),
            createBlock({ id: "b", order: 1 }),
            createBlock({ id: "c", order: 2 }),
            createBlock({ id: "d", order: 3 }),
        ];
        expect(moveBlockToIndexById(blocks, "a", 3).map((block) => block.id)).toEqual(["b", "c", "d", "a"]);
        expect(moveBlockToIndexById(blocks, "d", 0).map((block) => block.id)).toEqual(["d", "a", "b", "c"]);
        expect(() => moveBlockToIndexById(blocks, "missing", 1)).toThrow(/Block not found/);
        expect(() => moveBlockToIndexById(blocks, "a", -1)).toThrow(/Block index/);
    });
    it("sets suggestion collapsed state", () => {
        const block = createBlock({ order: 0 });
        const suggestion = createSuggestion({
            sourceBlock: block,
            actionId: "gap-hunter",
            scope: "block",
        });
        const collapsed = setSuggestionCollapsed(suggestion, true);
        expect(collapsed.isCollapsed).toBe(true);
        const dismissed = dismissSuggestion(collapsed);
        expect(() => setSuggestionCollapsed(dismissed, false)).toThrow(/Cannot collapse a dismissed suggestion/);
    });
    it("creates and validates actions", () => {
        const action = createAction({
            name: "Gap Hunter",
            type: "predefined",
            scope: "block",
            description: "Find gaps",
        });
        expect(action.id.startsWith("action_")).toBe(true);
        expect(action.name).toBe("Gap Hunter");
        expect(action.description).toBe("Find gaps");
    });
    it("validates allowed scopes when creating actions", () => {
        const action = createAction({
            name: "Consistency Check",
            type: "predefined",
            scope: "block",
            allowedScopes: ["block", "document"],
        });
        expect(action.allowedScopes).toEqual(["block", "document"]);
        expect(() => createAction({
            name: "Invalid",
            type: "predefined",
            scope: "document",
            allowedScopes: ["block"],
        })).toThrow(/must be included in allowed scopes/);
    });
    it("requires prompt templates for custom actions", () => {
        expect(() => createAction({
            name: "Custom",
            type: "custom",
            scope: "document",
        })).toThrow(/prompt template/);
    });
    it("rejects invalid suggestion scope", () => {
        const block = createBlock({ order: 0 });
        expect(() => createSuggestion({
            sourceBlock: block,
            actionId: "gap-hunter",
            scope: "invalid",
        })).toThrow(/Invalid action scope/);
    });
    it("rejects invalid stakeholder persona values", () => {
        const block = createBlock({ order: 0 });
        expect(() => createSuggestion({
            sourceBlock: block,
            actionId: "stakeholder-review",
            scope: "document",
            stakeholderPersona: "Sales",
        })).toThrow(/Invalid stakeholder persona/);
    });
});
