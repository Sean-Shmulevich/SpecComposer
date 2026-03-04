import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from "react";
import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { Input } from "../../../shared/ui/Input";
import { PROVIDER_LABELS, } from "../model/providerSettings";
import { useProviderSettingsStore } from "../model/providerSettingsStore";
export function AiProviderSettingsPanel({ onClose }) {
    const draftSettings = useProviderSettingsStore((state) => state.draftSettings);
    const savedSettings = useProviderSettingsStore((state) => state.savedSettings);
    const hasSavedCredentials = useProviderSettingsStore((state) => state.hasSavedCredentials);
    const isDirty = useProviderSettingsStore((state) => state.isDirty);
    const lastError = useProviderSettingsStore((state) => state.lastError);
    const setProvider = useProviderSettingsStore((state) => state.setProvider);
    const setModel = useProviderSettingsStore((state) => state.setModel);
    const setApiKey = useProviderSettingsStore((state) => state.setApiKey);
    const saveSettings = useProviderSettingsStore((state) => state.saveSettings);
    const clearApiKey = useProviderSettingsStore((state) => state.clearApiKey);
    const clearError = useProviderSettingsStore((state) => state.clearError);
    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };
        document.addEventListener("keydown", handleEscape);
        return () => {
            document.removeEventListener("keydown", handleEscape);
        };
    }, [onClose]);
    return (_jsx("div", { className: "fixed inset-0 z-40 flex items-start justify-center bg-zinc-900/45 px-4 py-10", role: "presentation", onClick: onClose, children: _jsx("div", { className: "w-full max-w-xl", role: "dialog", "aria-label": "AI provider settings", "aria-modal": "true", onClick: (event) => event.stopPropagation(), children: _jsx(Card, { title: "AI Provider Settings", description: "Configure your provider and API key. Keys are stored locally in this browser and used for client-side requests.", className: "border-zinc-300 bg-white", children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-sm font-medium text-zinc-800", htmlFor: "provider-select", children: "Provider" }), _jsx("select", { id: "provider-select", "aria-label": "Select AI provider", className: "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20", value: draftSettings.provider, onChange: (event) => setProvider(event.target.value), children: Object.entries(PROVIDER_LABELS).map(([provider, label]) => (_jsx("option", { value: provider, children: label }, provider))) })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-sm font-medium text-zinc-800", htmlFor: "model-input", children: "Model" }), _jsx(Input, { id: "model-input", "aria-label": "AI model", placeholder: "e.g. gpt-4o-mini", value: draftSettings.model, onChange: (event) => setModel(event.target.value) })] }), _jsxs("div", { children: [_jsx("label", { className: "mb-1 block text-sm font-medium text-zinc-800", htmlFor: "api-key-input", children: "API Key" }), _jsx(Input, { id: "api-key-input", "aria-label": "API key", placeholder: "Paste provider API key", type: "password", value: draftSettings.apiKey, onChange: (event) => setApiKey(event.target.value) })] }), lastError ? (_jsxs("div", { className: "rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700", children: [_jsx("p", { children: lastError }), _jsx("button", { className: "mt-1 text-xs font-semibold underline", type: "button", onClick: clearError, children: "Dismiss" })] })) : null, _jsxs("div", { className: "rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700", children: [_jsxs("p", { children: ["Saved configuration: ", _jsx("span", { className: "font-semibold", children: PROVIDER_LABELS[savedSettings.provider] }), " /", " ", _jsx("span", { className: "font-semibold", children: savedSettings.model })] }), _jsx("p", { className: "mt-1", children: hasSavedCredentials ? "API key saved." : "No saved API key yet. Suggestions will use local fallback output." })] }), _jsxs("div", { className: "flex flex-wrap items-center justify-end gap-2", children: [_jsx(Button, { variant: "ghost", onClick: clearApiKey, children: "Clear Key" }), _jsx(Button, { variant: "secondary", onClick: onClose, children: "Close" }), _jsx(Button, { onClick: saveSettings, disabled: !isDirty, children: "Save Settings" })] })] }) }) }) }));
}
