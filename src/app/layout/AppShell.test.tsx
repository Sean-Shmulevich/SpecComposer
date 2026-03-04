/** @vitest-environment jsdom */

import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { AI_PROVIDER_SETTINGS_STORAGE_KEY, createDefaultProviderSettings, saveProviderSettingsToStorage } from "../../features/ai/model/providerSettings";
import { resetProviderSettingsStoreForTests } from "../../features/ai/model/providerSettingsStore";
import { AppShell } from "./AppShell";

function ShellHarness(): JSX.Element {
  return (
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<p>Editor Content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("AppShell", () => {
  beforeEach(() => {
    installMockLocalStorage();
    saveProviderSettingsToStorage(createDefaultProviderSettings());
    resetProviderSettingsStoreForTests();
  });

  afterEach(() => {
    cleanup();
  });

  it("opens AI settings panel and saves provider configuration", () => {
    render(<ShellHarness />);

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
});

function installMockLocalStorage(): void {
  const values = new Map<string, string>();

  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, String(value));
      },
      removeItem: (key: string) => {
        values.delete(key);
      },
      clear: () => {
        values.clear();
      },
    },
  });
}
