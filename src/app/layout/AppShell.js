import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Outlet } from "react-router-dom";
import { useUiStore } from "../store/uiStore";
import { Button } from "../../shared/ui/Button";
import { AiProviderSettingsPanel } from "../../features/ai/components/AiProviderSettingsPanel";
export function AppShell() {
    const sidebarOpen = useUiStore((state) => state.sidebarOpen);
    const toggleSidebar = useUiStore((state) => state.toggleSidebar);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    return (_jsxs("div", { className: "mx-auto flex min-h-screen max-w-7xl flex-col px-4 py-6 sm:px-6 lg:px-8", children: [_jsxs("header", { className: "mb-6 flex items-center justify-between rounded-panel border border-zinc-200 bg-white/80 px-5 py-4 shadow-panel backdrop-blur", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold uppercase tracking-[0.2em] text-zinc-500", children: "SpecComposer" }), _jsx("h1", { className: "text-xl font-semibold text-ink", children: "Structured Spec Workspace" })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Button, { variant: "ghost", onClick: () => setIsSettingsOpen(true), "aria-label": "Open AI provider settings", children: "AI Settings" }), _jsx(Button, { variant: "ghost", onClick: toggleSidebar, "aria-label": "Toggle outline panel", children: sidebarOpen ? "Hide Outline" : "Show Outline" })] })] }), _jsxs("main", { className: "grid flex-1 gap-6 lg:grid-cols-[260px_1fr]", children: [sidebarOpen ? (_jsxs("aside", { className: "rounded-panel border border-zinc-200 bg-white/90 p-4 shadow-panel", children: [_jsx("h2", { className: "text-sm font-semibold uppercase tracking-[0.16em] text-zinc-500", children: "Outline" }), _jsx("p", { className: "mt-3 text-sm text-zinc-600", children: "Block navigation and document list will live here." })] })) : null, _jsx("section", { className: "rounded-panel border border-zinc-200 bg-white p-5 shadow-panel", children: _jsx(Outlet, {}) })] }), isSettingsOpen ? _jsx(AiProviderSettingsPanel, { onClose: () => setIsSettingsOpen(false) }) : null] }));
}
