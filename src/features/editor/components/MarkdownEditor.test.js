import { jsx as _jsx } from "react/jsx-runtime";
/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MarkdownEditor } from "./MarkdownEditor";
describe("MarkdownEditor", () => {
    it("toggles between edit and preview modes", () => {
        render(_jsx(MarkdownEditor, { blockLabel: "Block 1", markdown: "- item", onChange: vi.fn() }));
        expect(screen.getByLabelText("Block 1 markdown")).toBeInTheDocument();
        fireEvent.click(screen.getByRole("button", { name: "Block 1 preview mode" }));
        expect(screen.queryByLabelText("Block 1 markdown")).not.toBeInTheDocument();
        expect(screen.getByLabelText("Block 1 markdown preview")).toBeInTheDocument();
        expect(screen.getByText("item")).toBeInTheDocument();
    });
    it("emits updates while editing", () => {
        const onChange = vi.fn();
        render(_jsx(MarkdownEditor, { blockLabel: "Block 2", markdown: "", onChange: onChange }));
        fireEvent.change(screen.getByLabelText("Block 2 markdown"), { target: { value: "## Heading" } });
        expect(onChange).toHaveBeenCalledWith("## Heading");
    });
});
