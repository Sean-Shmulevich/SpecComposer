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

  it("captures invalid operations as errors", () => {
    useEditorStore.getState().deleteBlock("intro");

    expect(useEditorStore.getState().lastError).toMatch(/final block/);

    useEditorStore.getState().clearError();
    expect(useEditorStore.getState().lastError).toBeUndefined();
  });
});
