import { useEffect } from "react";

import { Button } from "../../../shared/ui/Button";
import { Card } from "../../../shared/ui/Card";
import { Input } from "../../../shared/ui/Input";
import {
  PROVIDER_LABELS,
  type LlmProvider,
} from "../model/providerSettings";
import { useProviderSettingsStore } from "../model/providerSettingsStore";

type AiProviderSettingsPanelProps = {
  onClose: () => void;
};

export function AiProviderSettingsPanel({ onClose }: AiProviderSettingsPanelProps): JSX.Element {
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
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("keydown", handleEscape);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center bg-zinc-900/45 px-4 py-10" role="presentation" onClick={onClose}>
      <div className="w-full max-w-xl" role="dialog" aria-label="AI provider settings" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <Card
          title="AI Provider Settings"
          description="Configure your provider and API key. Keys are stored locally in this browser and used for client-side requests."
          className="border-zinc-300 bg-white"
        >
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-800" htmlFor="provider-select">
                Provider
              </label>
              <select
                id="provider-select"
                aria-label="Select AI provider"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                value={draftSettings.provider}
                onChange={(event) => setProvider(event.target.value as LlmProvider)}
              >
                {Object.entries(PROVIDER_LABELS).map(([provider, label]) => (
                  <option key={provider} value={provider}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-800" htmlFor="model-input">
                Model
              </label>
              <Input
                id="model-input"
                aria-label="AI model"
                placeholder="e.g. gpt-4o-mini"
                value={draftSettings.model}
                onChange={(event) => setModel(event.target.value)}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-zinc-800" htmlFor="api-key-input">
                API Key
              </label>
              <Input
                id="api-key-input"
                aria-label="API key"
                placeholder="Paste provider API key"
                type="password"
                value={draftSettings.apiKey}
                onChange={(event) => setApiKey(event.target.value)}
              />
            </div>

            {lastError ? (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                <p>{lastError}</p>
                <button className="mt-1 text-xs font-semibold underline" type="button" onClick={clearError}>
                  Dismiss
                </button>
              </div>
            ) : null}

            <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700">
              <p>
                Saved configuration: <span className="font-semibold">{PROVIDER_LABELS[savedSettings.provider]}</span> /{" "}
                <span className="font-semibold">{savedSettings.model}</span>
              </p>
              <p className="mt-1">{hasSavedCredentials ? "API key saved." : "No saved API key yet. Suggestions will use local fallback output."}</p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button variant="ghost" onClick={clearApiKey}>
                Clear Key
              </Button>
              <Button variant="secondary" onClick={onClose}>
                Close
              </Button>
              <Button onClick={saveSettings} disabled={!isDirty}>
                Save Settings
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
