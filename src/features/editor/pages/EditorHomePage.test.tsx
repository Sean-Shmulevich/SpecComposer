/** @vitest-environment jsdom */

import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createBlock, createDocument } from "../model";
import { useEditorStore } from "../model/editorStore";
import { EditorHomePage } from "./EditorHomePage";

function resetEditorStore(): void {
  useEditorStore.setState({
    document: createDocument({
      title: "Untitled Spec",
      blocks: [
        createBlock({ id: "intro", order: 0, title: "Introduction", markdown: "Top level overview" }),
        createBlock({ id: "details", order: 1, title: "Details", markdown: "Detailed requirements" }),
      ],
    }),
    lastError: undefined,
  });
}

function createDataTransfer(): DataTransfer {
  const values = new Map<string, string>();

  return {
    dropEffect: "move",
    effectAllowed: "move",
    files: [] as unknown as FileList,
    items: [] as unknown as DataTransferItemList,
    types: [],
    clearData: (type?: string) => {
      if (type) {
        values.delete(type);
        return;
      }

      values.clear();
    },
    getData: (type: string) => values.get(type) ?? "",
    setData: (type: string, data: string) => {
      values.set(type, data);
    },
    setDragImage: () => undefined,
  } as DataTransfer;
}

describe("EditorHomePage", () => {
  beforeEach(() => {
    resetEditorStore();
  });

  afterEach(() => {
    cleanup();
  });

  it("collapses a block to title-only view and expands it back", () => {
    render(<EditorHomePage />);

    expect(screen.getByLabelText("Block 1 title")).toBeInTheDocument();
    expect(screen.getByLabelText("Block 1 markdown")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Collapse" })[0]!);

    expect(screen.queryByLabelText("Block 1 title")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Block 1 markdown")).not.toBeInTheDocument();
    expect(screen.getByText("Introduction")).toBeInTheDocument();
    expect(useEditorStore.getState().document.blocks[0]?.isCollapsed).toBe(true);

    fireEvent.click(screen.getAllByRole("button", { name: "Expand" })[0]!);

    expect(screen.getByLabelText("Block 1 title")).toBeInTheDocument();
    expect(screen.getByLabelText("Block 1 markdown")).toBeInTheDocument();
    expect(useEditorStore.getState().document.blocks[0]?.isCollapsed).toBe(false);
  });

  it("reorders blocks with drag and drop", () => {
    render(<EditorHomePage />);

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
    useEditorStore.setState({
      document: createDocument({
        title: "Spec",
        blocks: [
          createBlock({ id: "block_1", order: 0, title: "Intro", markdown: "Intro content" }),
          createBlock({ id: "block_2", order: 1, title: "Scope", markdown: "Scope content" }),
        ],
      }),
      lastError: undefined,
      pendingActionTarget: undefined,
    });
  });

  it("opens the action dropdown and visually labels document-scoped actions", () => {
    render(<EditorHomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));

    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getByText("Stakeholder Review")).toBeInTheDocument();
    expect(screen.getAllByText("Document")).toHaveLength(2);
  });

  it("wires selected action to the block represented by the clicked trigger", () => {
    render(<EditorHomePage />);

    fireEvent.click(screen.getByRole("button", { name: "Open AI actions between block 1 and block 2" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Gap Hunter/i }));

    expect(useEditorStore.getState().pendingActionTarget).toEqual({
      blockId: "block_1",
      actionId: "gap-hunter",
      scope: "block",
    });
  });
});
