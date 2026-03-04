/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from "vitest";
import { EDITOR_DOCUMENT_STORAGE_KEY, createDefaultEditorWorkspace, loadEditorWorkspaceFromStorage, normalizeEditorWorkspace, saveEditorWorkspaceToStorage, } from "./documentStorage";
describe("documentStorage", () => {
    beforeEach(() => {
        installMockLocalStorage();
    });
    it("round-trips workspace snapshots through localStorage", () => {
        const workspace = createDefaultEditorWorkspace();
        workspace.documents[0].title = "Primary Spec";
        saveEditorWorkspaceToStorage(workspace);
        const loaded = loadEditorWorkspaceFromStorage();
        expect(loaded.documents).toHaveLength(1);
        expect(loaded.documents[0]?.title).toBe("Primary Spec");
        expect(loaded.activeDocumentId).toBe(workspace.activeDocumentId);
    });
    it("falls back to defaults for malformed storage payloads", () => {
        window.localStorage.setItem(EDITOR_DOCUMENT_STORAGE_KEY, "{ bad json");
        const loaded = loadEditorWorkspaceFromStorage();
        expect(loaded.documents).toHaveLength(1);
        expect(loaded.documents[0]?.blocks).toHaveLength(1);
    });
    it("normalizes malformed documents into a valid workspace", () => {
        const normalized = normalizeEditorWorkspace({
            version: 1,
            activeDocumentId: "unknown",
            documents: [
                {
                    id: "doc_1",
                    title: "",
                    blocks: [{ id: "block_1", order: 4, title: "A", markdown: "x" }],
                },
            ],
        });
        expect(normalized.activeDocumentId).toBe("doc_1");
        expect(normalized.documents[0]?.title).toBe("Untitled Spec");
        expect(normalized.documents[0]?.blocks[0]?.order).toBe(0);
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
