import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { useUiStore } from "../store/uiStore";
import { Button } from "../../shared/ui/Button";
import { Input } from "../../shared/ui/Input";
import { AiProviderSettingsPanel } from "../../features/ai/components/AiProviderSettingsPanel";
import { useEditorStore } from "../../features/editor/model";
import { downloadMarkdownExport, serializeDocumentToMarkdown } from "../../features/editor/lib/markdownExport";
export function AppShell() {
    const sidebarOpen = useUiStore((state) => state.sidebarOpen);
    const toggleSidebar = useUiStore((state) => state.toggleSidebar);
    const documents = useEditorStore((state) => state.documents);
    const activeDocumentId = useEditorStore((state) => state.activeDocumentId);
    const activeDocument = useEditorStore((state) => state.document);
    const createDocument = useEditorStore((state) => state.createDocument);
    const switchDocument = useEditorStore((state) => state.switchDocument);
    const renameDocument = useEditorStore((state) => state.renameDocument);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [titleDraft, setTitleDraft] = useState(activeDocument.title);
    const [exportError, setExportError] = useState(undefined);
    useEffect(() => {
        setTitleDraft(activeDocument.title);
    }, [activeDocument.id, activeDocument.title]);
    const commitTitle = () => {
        renameDocument(activeDocument.id, titleDraft);
    };
    const handleExportMarkdown = () => {
        try {
            const markdown = serializeDocumentToMarkdown(activeDocument);
            downloadMarkdownExport(activeDocument.title, markdown);
            setExportError(undefined);
        }
        catch (error) {
            setExportError(toErrorMessage(error));
        }
    };
    return (_jsxs("div", { className: "mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8", children: [_jsxs("header", { className: "mb-6 flex items-center justify-between rounded-panel border border-zinc-200 bg-white/80 px-5 py-4 shadow-panel backdrop-blur", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500", children: "SpecComposer" }), _jsx("h1", { className: "text-xl font-semibold text-ink", children: "Structured Spec Workspace" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Button, { variant: "secondary", onClick: handleExportMarkdown, "aria-label": "Export current document as Markdown", children: "Export Markdown" }), _jsx(Button, { variant: "ghost", onClick: () => setIsSettingsOpen(true), "aria-label": "Open AI provider settings", children: "AI Settings" }), _jsx(Button, { variant: "ghost", onClick: toggleSidebar, "aria-label": "Toggle outline panel", children: sidebarOpen ? "Hide Outline" : "Show Outline" })] })] }), _jsxs("main", { className: "grid flex-1 gap-6 lg:grid-cols-[260px_1fr]", children: [sidebarOpen ? (_jsxs("aside", { className: "rounded-panel border border-zinc-200 bg-white/90 p-4 shadow-panel", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsx("h2", { className: "text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500", children: "Documents" }), _jsx(Button, { variant: "ghost", onClick: () => createDocument(), "aria-label": "Create new document", children: "New" })] }), _jsxs("div", { className: "mt-3", children: [_jsx("label", { className: "mb-1 block text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500", htmlFor: "active-document-title", children: "Active title" }), _jsx(Input, { id: "active-document-title", "aria-label": "Active document title", value: titleDraft, onChange: (event) => setTitleDraft(event.target.value), onBlur: commitTitle, onKeyDown: (event) => {
                                            if (event.key === "Enter") {
                                                commitTitle();
                                            }
                                        } })] }), _jsx("ul", { className: "mt-4 space-y-2", "aria-label": "Document list", children: documents.map((document) => {
                                    const isActive = document.id === activeDocumentId;
                                    return (_jsx("li", { children: _jsxs("button", { type: "button", onClick: () => switchDocument(document.id), className: `w-full rounded-lg border px-3 py-2 text-left text-sm transition ${isActive
                                                ? "border-accent bg-accent/10 text-zinc-900"
                                                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50"}`, "aria-current": isActive ? "true" : undefined, "aria-label": `Open document ${document.title}`, children: [_jsx("p", { className: "truncate font-medium", children: document.title }), _jsxs("p", { className: "mt-0.5 text-xs text-zinc-500", children: [document.blocks.length, " blocks"] })] }) }, document.id));
                                }) })] })) : null, _jsx("section", { className: "rounded-panel border border-zinc-200 bg-white p-5 shadow-panel", children: _jsx(Outlet, {}) })] }), exportError ? (_jsxs("p", { className: "mt-4 text-sm text-rose-700", role: "alert", children: ["Export failed: ", exportError] })) : null, isSettingsOpen ? _jsx(AiProviderSettingsPanel, { onClose: () => setIsSettingsOpen(false) }) : null] }));
}
function toErrorMessage(error) {
    if (error instanceof Error) {
        return error.message;
    }
    return "Unexpected export error.";
}
