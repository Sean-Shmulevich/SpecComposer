import { create } from "zustand";

import {
  appendBlock,
  createBlock,
  createDocument,
  duplicateBlockById,
  insertBlockAt,
  moveBlockDownById,
  moveBlockToIndexById,
  moveBlockUpById,
  removeBlockById,
  setBlockCollapsed,
  updateBlockMarkdown,
  updateBlockTitle,
  type BlockModel,
  type DocumentModel,
} from "./documentModels";

type EditorState = {
  document: DocumentModel;
  lastError?: string;
  updateBlockTitle: (blockId: string, title: string) => void;
  updateBlockMarkdown: (blockId: string, markdown: string) => void;
  addBlock: (afterBlockId?: string) => void;
  deleteBlock: (blockId: string) => void;
  duplicateBlock: (blockId: string) => void;
  moveBlockUp: (blockId: string) => void;
  moveBlockDown: (blockId: string) => void;
  moveBlockToIndex: (blockId: string, nextIndex: number) => void;
  setBlockCollapsed: (blockId: string, isCollapsed: boolean) => void;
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
        return {
          document: withUpdatedBlocks(state.document, removeBlockById(state.document.blocks, blockId)),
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

function withUpdatedBlocks(document: DocumentModel, blocks: BlockModel[]): DocumentModel {
  return {
    ...document,
    blocks,
    updatedAt: new Date().toISOString(),
  };
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unexpected editor error.";
}
