import { create } from "zustand";

import {
  DEFAULT_MODEL_BY_PROVIDER,
  createDefaultProviderSettings,
  isProviderSettingsConfigured,
  loadProviderSettingsFromStorage,
  saveProviderSettingsToStorage,
  type LlmProvider,
  type ProviderSettings,
} from "./providerSettings";

export type ProviderSettingsState = {
  draftSettings: ProviderSettings;
  savedSettings: ProviderSettings;
  hasSavedCredentials: boolean;
  isDirty: boolean;
  lastError?: string;
  setProvider: (provider: LlmProvider) => void;
  setModel: (model: string) => void;
  setApiKey: (apiKey: string) => void;
  saveSettings: () => void;
  clearApiKey: () => void;
  clearError: () => void;
};

export const useProviderSettingsStore = create<ProviderSettingsState>((set) => {
  const initialSavedSettings = loadProviderSettingsFromStorage();

  return {
    draftSettings: initialSavedSettings,
    savedSettings: initialSavedSettings,
    hasSavedCredentials: isProviderSettingsConfigured(initialSavedSettings),
    isDirty: false,
    lastError: undefined,
    setProvider: (provider) => {
      set((state) => {
        const previousProvider = state.draftSettings.provider;
        const previousDefaultModel = DEFAULT_MODEL_BY_PROVIDER[previousProvider];
        const shouldResetModel = !state.draftSettings.model.trim() || state.draftSettings.model === previousDefaultModel;

        const nextDraftSettings: ProviderSettings = {
          ...state.draftSettings,
          provider,
          model: shouldResetModel ? DEFAULT_MODEL_BY_PROVIDER[provider] : state.draftSettings.model,
        };

        return {
          draftSettings: nextDraftSettings,
          isDirty: areSettingsDifferent(nextDraftSettings, state.savedSettings),
          lastError: undefined,
        };
      });
    },
    setModel: (model) => {
      set((state) => {
        const nextDraftSettings = {
          ...state.draftSettings,
          model,
        };

        return {
          draftSettings: nextDraftSettings,
          isDirty: areSettingsDifferent(nextDraftSettings, state.savedSettings),
          lastError: undefined,
        };
      });
    },
    setApiKey: (apiKey) => {
      set((state) => {
        const nextDraftSettings = {
          ...state.draftSettings,
          apiKey,
        };

        return {
          draftSettings: nextDraftSettings,
          isDirty: areSettingsDifferent(nextDraftSettings, state.savedSettings),
          lastError: undefined,
        };
      });
    },
    saveSettings: () => {
      set((state) => {
        try {
          const normalizedSettings: ProviderSettings = {
            provider: state.draftSettings.provider,
            model: state.draftSettings.model.trim() || DEFAULT_MODEL_BY_PROVIDER[state.draftSettings.provider],
            apiKey: state.draftSettings.apiKey.trim(),
          };

          saveProviderSettingsToStorage(normalizedSettings);

          return {
            draftSettings: normalizedSettings,
            savedSettings: normalizedSettings,
            hasSavedCredentials: isProviderSettingsConfigured(normalizedSettings),
            isDirty: false,
            lastError: undefined,
          };
        } catch (error) {
          return {
            lastError: toErrorMessage(error),
          };
        }
      });
    },
    clearApiKey: () => {
      set((state) => {
        try {
          const nextSettings: ProviderSettings = {
            ...state.draftSettings,
            apiKey: "",
          };

          saveProviderSettingsToStorage(nextSettings);

          return {
            draftSettings: nextSettings,
            savedSettings: nextSettings,
            hasSavedCredentials: false,
            isDirty: false,
            lastError: undefined,
          };
        } catch (error) {
          return {
            lastError: toErrorMessage(error),
          };
        }
      });
    },
    clearError: () => {
      set({ lastError: undefined });
    },
  };
});

export function resetProviderSettingsStoreForTests(): void {
  const defaultSettings = createDefaultProviderSettings();

  useProviderSettingsStore.setState({
    draftSettings: defaultSettings,
    savedSettings: defaultSettings,
    hasSavedCredentials: false,
    isDirty: false,
    lastError: undefined,
  });
}

function areSettingsDifferent(left: ProviderSettings, right: ProviderSettings): boolean {
  return left.provider !== right.provider || left.model !== right.model || left.apiKey !== right.apiKey;
}

function toErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unable to update AI settings.";
}
