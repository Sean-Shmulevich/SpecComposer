import { jsx as _jsx } from "react/jsx-runtime";
/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AI_PROVIDER_SETTINGS_STORAGE_KEY, createDefaultProviderSettings, saveProviderSettingsToStorage } from "../../features/ai/model/providerSettings";
import { resetProviderSettingsStoreForTests } from "../../features/ai/model/providerSettingsStore";
import { createBlock, createDocument } from "../../features/editor/model";
import { resetEditorStoreForTests, useEditorStore } from "../../features/editor/model/editorStore";
import { AppShell } from "./AppShell";
function ShellHarness() {
    return (_jsx(MemoryRouter, { initialEntries: ["/"], children: _jsx(Routes, { children: _jsx(Route, { element: _jsx(AppShell, {}), children: _jsx(Route, { index: true, element: _jsx("p", { children: "Editor Content" }) }) }) }) }));
}
describe("AppShell", () => {
    beforeEach(() => {
        installMockLocalStorage();
        saveProviderSettingsToStorage(createDefaultProviderSettings());
        resetProviderSettingsStoreForTests();
        const firstDocument = createDocument({
            id: "doc_alpha",
            title: "Alpha Spec",
            blocks: [createBlock({ id: "alpha_intro", order: 0, title: "Introduction" })],
        });
        const secondDocument = createDocument({
            id: "doc_beta",
            title: "Beta Spec",
            blocks: [createBlock({ id: "beta_intro", order: 0, title: "Overview" })],
        });
        resetEditorStoreForTests({
            documents: [firstDocument, secondDocument],
            activeDocumentId: firstDocument.id,
        });
    });
    afterEach(() => {
        cleanup();
    });
    it("opens AI settings panel and saves provider configuration", () => {
        render(_jsx(ShellHarness, {}));
        fireEvent.click(screen.getByRole("button", { name: "Open AI provider settings" }));
        expect(screen.getByRole("dialog", { name: "AI provider settings" })).toBeInTheDocument();
        fireEvent.change(screen.getByLabelText("Select AI provider"), { target: { value: "anthropic" } });
        fireEvent.change(screen.getByLabelText("AI model"), { target: { value: "claude-3-7-sonnet-latest" } });
        fireEvent.change(screen.getByLabelText("API key"), { target: { value: "my-key" } });
        fireEvent.click(screen.getByRole("button", { name: "Save Settings" }));
        const raw = window.localStorage.getItem(AI_PROVIDER_SETTINGS_STORAGE_KEY);
        expect(raw).toBeTruthy();
        expect(raw).toContain("anthropic");
        expect(raw).toContain("claude-3-7-sonnet-latest");
        expect(raw).toContain("my-key");
    });
    it("shows and switches documents from the sidebar", () => {
        render(_jsx(ShellHarness, {}));
        expect(screen.getByRole("button", { name: "Open document Alpha Spec" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Open document Beta Spec" })).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Open document Beta Spec" }));
        expect(useEditorStore.getState().activeDocumentId).toBe("doc_beta");
    });
    it("creates a new document and renames the active document", () => {
        render(_jsx(ShellHarness, {}));
        fireEvent.click(screen.getByRole("button", { name: "Create new document" }));
        expect(useEditorStore.getState().documents).toHaveLength(3);
        fireEvent.change(screen.getByLabelText("Active document title"), { target: { value: "Renamed Spec" } });
        fireEvent.blur(screen.getByLabelText("Active document title"));
        expect(useEditorStore.getState().document.title).toBe("Renamed Spec");
    });
    it("exports the active document as clean markdown", async () => {
        const createObjectUrl = vi.fn(() => "blob:spec");
        const revokeObjectUrl = vi.fn();
        const originalCreateObjectUrl = URL.createObjectURL;
        const originalRevokeObjectUrl = URL.revokeObjectURL;
        URL.createObjectURL = createObjectUrl;
        URL.revokeObjectURL = revokeObjectUrl;
        const anchorClickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => undefined);
        const appendChildSpy = vi.spyOn(document.body, "appendChild");
        render(_jsx(ShellHarness, {}));
        fireEvent.click(screen.getByRole("button", { name: "Export current document as Markdown" }));
        expect(createObjectUrl).toHaveBeenCalledTimes(1);
        const firstCreateObjectUrlCall = createObjectUrl.mock.calls[0];
        expect(firstCreateObjectUrlCall).toBeDefined();
        const exportedBlob = firstCreateObjectUrlCall[0];
        expect(exportedBlob).toBeInstanceOf(Blob);
        expect(exportedBlob.type).toBe("text/markdown;charset=utf-8");
        expect(revokeObjectUrl).toHaveBeenCalledWith("blob:spec");
        expect(anchorClickSpy).toHaveBeenCalledTimes(1);
        const downloadAnchor = appendChildSpy.mock.calls.at(-1)?.[0];
        expect(downloadAnchor).toBeInstanceOf(HTMLAnchorElement);
        expect(downloadAnchor.download).toBe("alpha-spec.md");
        appendChildSpy.mockRestore();
        anchorClickSpy.mockRestore();
        URL.createObjectURL = originalCreateObjectUrl;
        URL.revokeObjectURL = originalRevokeObjectUrl;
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
