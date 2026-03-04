import { createBlock, createDocument, type DocumentModel } from "./documentModels";

export const EDITOR_DOCUMENT_STORAGE_KEY = "speccomposer.editor.documents.v1";

export interface EditorWorkspaceSnapshot {
  documents: DocumentModel[];
  activeDocumentId: string;
}

type PersistedEditorWorkspace = {
  version: 1;
  documents: unknown;
  activeDocumentId: unknown;
};

export function createDefaultEditorWorkspace(): EditorWorkspaceSnapshot {
  const document = createDocument({
    title: "Untitled Spec",
    blocks: [createBlock({ order: 0, title: "Introduction" })],
  });

  return {
    documents: [document],
    activeDocumentId: document.id,
  };
}

export function loadEditorWorkspaceFromStorage(): EditorWorkspaceSnapshot {
  if (typeof window === "undefined") {
    return createDefaultEditorWorkspace();
  }

  try {
    const rawValue = window.localStorage.getItem(EDITOR_DOCUMENT_STORAGE_KEY);
    if (!rawValue) {
      return createDefaultEditorWorkspace();
    }

    return normalizeEditorWorkspace(JSON.parse(rawValue));
  } catch {
    return createDefaultEditorWorkspace();
  }
}

export function saveEditorWorkspaceToStorage(snapshot: EditorWorkspaceSnapshot): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(
    EDITOR_DOCUMENT_STORAGE_KEY,
    JSON.stringify({
      version: 1,
      documents: snapshot.documents,
      activeDocumentId: snapshot.activeDocumentId,
    }),
  );
}

export function normalizeEditorWorkspace(input: unknown): EditorWorkspaceSnapshot {
  const fallback = createDefaultEditorWorkspace();

  if (!input || typeof input !== "object") {
    return fallback;
  }

  const candidate = input as Partial<PersistedEditorWorkspace>;
  const candidateDocuments = Array.isArray(candidate.documents) ? candidate.documents.map(normalizeDocument).filter(isDocumentModel) : [];

  if (candidateDocuments.length === 0) {
    return fallback;
  }

  const requestedActiveDocumentId = typeof candidate.activeDocumentId === "string" ? candidate.activeDocumentId : "";
  const activeDocument = candidateDocuments.find((document) => document.id === requestedActiveDocumentId) ?? candidateDocuments[0];

  if (!activeDocument) {
    return fallback;
  }

  return {
    documents: candidateDocuments,
    activeDocumentId: activeDocument.id,
  };
}

function normalizeDocument(input: unknown): DocumentModel | null {
  if (!input || typeof input !== "object") {
    return null;
  }

  const candidate = input as Partial<DocumentModel>;
  const blocks = Array.isArray(candidate.blocks)
    ? candidate.blocks
        .map((block, index) => {
          if (!block || typeof block !== "object") {
            return null;
          }

          const source = block as Partial<DocumentModel["blocks"][number]>;
          return createBlock({
            id: typeof source.id === "string" ? source.id : undefined,
            order: typeof source.order === "number" ? source.order : index,
            title: typeof source.title === "string" ? source.title : "Untitled Block",
            markdown: typeof source.markdown === "string" ? source.markdown : "",
            isCollapsed: source.isCollapsed === true,
          });
        })
        .filter(Boolean)
    : [];

  const sourceDocument = createDocument({
    id: typeof candidate.id === "string" ? candidate.id : undefined,
    title: typeof candidate.title === "string" ? candidate.title : "Untitled Spec",
    blocks: blocks.length > 0 ? (blocks as DocumentModel["blocks"]) : [createBlock({ order: 0, title: "Introduction" })],
    suggestions: Array.isArray(candidate.suggestions) ? candidate.suggestions : [],
    customActions: Array.isArray(candidate.customActions) ? candidate.customActions : [],
  });

  return {
    ...sourceDocument,
    createdAt: typeof candidate.createdAt === "string" ? candidate.createdAt : sourceDocument.createdAt,
    updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : sourceDocument.updatedAt,
  };
}

function isDocumentModel(value: DocumentModel | null): value is DocumentModel {
  return value !== null;
}
