export const LLM_PROVIDERS = ["openai", "anthropic"];
export const PROVIDER_LABELS = {
    openai: "OpenAI",
    anthropic: "Anthropic",
};
export const DEFAULT_MODEL_BY_PROVIDER = {
    openai: "gpt-4o-mini",
    anthropic: "claude-3-5-haiku-latest",
};
export const AI_PROVIDER_SETTINGS_STORAGE_KEY = "speccomposer.ai.providerSettings.v1";
export function createDefaultProviderSettings(provider = "openai") {
    return {
        provider,
        model: DEFAULT_MODEL_BY_PROVIDER[provider],
        apiKey: "",
    };
}
export function normalizeProviderSettings(input) {
    const fallback = createDefaultProviderSettings();
    if (!input || typeof input !== "object") {
        return fallback;
    }
    const candidate = input;
    const provider = candidate.provider;
    const normalizedProvider = provider === "openai" || provider === "anthropic" ? provider : fallback.provider;
    const model = typeof candidate.model === "string" ? candidate.model.trim() : "";
    const apiKey = typeof candidate.apiKey === "string" ? candidate.apiKey.trim() : "";
    return {
        provider: normalizedProvider,
        model: model || DEFAULT_MODEL_BY_PROVIDER[normalizedProvider],
        apiKey,
    };
}
export function loadProviderSettingsFromStorage() {
    if (typeof window === "undefined") {
        return createDefaultProviderSettings();
    }
    try {
        const rawValue = window.localStorage.getItem(AI_PROVIDER_SETTINGS_STORAGE_KEY);
        if (!rawValue) {
            return createDefaultProviderSettings();
        }
        return normalizeProviderSettings(JSON.parse(rawValue));
    }
    catch {
        return createDefaultProviderSettings();
    }
}
export function saveProviderSettingsToStorage(settings) {
    if (typeof window === "undefined") {
        return;
    }
    window.localStorage.setItem(AI_PROVIDER_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}
export function isProviderSettingsConfigured(settings) {
    return settings.apiKey.trim().length > 0 && settings.model.trim().length > 0;
}
