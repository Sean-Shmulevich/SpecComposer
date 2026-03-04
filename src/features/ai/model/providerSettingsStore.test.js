/** @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from "vitest";
import { AI_PROVIDER_SETTINGS_STORAGE_KEY, createDefaultProviderSettings, loadProviderSettingsFromStorage, saveProviderSettingsToStorage, } from "./providerSettings";
import { resetProviderSettingsStoreForTests, useProviderSettingsStore } from "./providerSettingsStore";
describe("providerSettingsStore", () => {
    beforeEach(() => {
        installMockLocalStorage();
        saveProviderSettingsToStorage(createDefaultProviderSettings());
        resetProviderSettingsStoreForTests();
    });
    it("saves provider settings to local storage", () => {
        useProviderSettingsStore.getState().setProvider("anthropic");
        useProviderSettingsStore.getState().setModel("claude-3-7-sonnet-latest");
        useProviderSettingsStore.getState().setApiKey(" test-key ");
        useProviderSettingsStore.getState().saveSettings();
        const saved = loadProviderSettingsFromStorage();
        expect(saved.provider).toBe("anthropic");
        expect(saved.model).toBe("claude-3-7-sonnet-latest");
        expect(saved.apiKey).toBe("test-key");
        expect(useProviderSettingsStore.getState().hasSavedCredentials).toBe(true);
        expect(useProviderSettingsStore.getState().isDirty).toBe(false);
    });
    it("clears only the saved api key", () => {
        useProviderSettingsStore.setState({
            draftSettings: {
                provider: "openai",
                model: "gpt-4o",
                apiKey: "secret",
            },
            savedSettings: {
                provider: "openai",
                model: "gpt-4o",
                apiKey: "secret",
            },
            hasSavedCredentials: true,
            isDirty: false,
            lastError: undefined,
        });
        useProviderSettingsStore.getState().clearApiKey();
        const savedRaw = window.localStorage.getItem(AI_PROVIDER_SETTINGS_STORAGE_KEY);
        expect(savedRaw).toBeTruthy();
        const saved = loadProviderSettingsFromStorage();
        expect(saved.provider).toBe("openai");
        expect(saved.model).toBe("gpt-4o");
        expect(saved.apiKey).toBe("");
        expect(useProviderSettingsStore.getState().hasSavedCredentials).toBe(false);
    });
    it("resets to defaults when storage is malformed", () => {
        window.localStorage.setItem(AI_PROVIDER_SETTINGS_STORAGE_KEY, "{ bad json");
        expect(loadProviderSettingsFromStorage()).toEqual(createDefaultProviderSettings());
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
