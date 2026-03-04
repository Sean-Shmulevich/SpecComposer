import { beforeEach, describe, expect, it } from "vitest";

import { createBlock, createDocument } from "./documentModels";
import { useEditorStore } from "./editorStore";

function resetEditorStore(): void {
  useEditorStore.setState({
    document: createDocument({
      title: "Untitled Spec",
      blocks: [createBlock({ id: "intro", order: 0, title: "Introduction" })],
    }),
    lastError: undefined,
    pendingActionTarget: undefined,
  });
}

describe("editorStore", () => {
  beforeEach(() => {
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

    useEditorStore.getState().updateBlockTitle(secondBlockId!, "Functional Requirements");
    useEditorStore.getState().duplicateBlock(secondBlockId!);
    useEditorStore.getState().moveBlockUp(secondBlockId!);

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

    useEditorStore.getState().moveBlockToIndex(firstId!, 2);
    useEditorStore.getState().setBlockCollapsed(lastId!, true);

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
    useEditorStore.getState().moveBlockToIndex(secondBlockId!, 0);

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
});
