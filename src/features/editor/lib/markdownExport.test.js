import { describe, expect, it } from "vitest";
import { createBlock, createDocument, createSuggestion } from "../model/documentModels";
import { buildMarkdownExportFileName, serializeBlocksToMarkdown, serializeDocumentToMarkdown } from "./markdownExport";
describe("markdownExport", () => {
    it("serializes blocks to plain markdown headings and body content", () => {
        const blocks = [
            createBlock({ id: "block_b", order: 1, title: "Requirements", markdown: "- Add MFA\r\n- Add RBAC\r\n" }),
            createBlock({ id: "block_a", order: 0, title: "Overview", markdown: "Team-facing scope" }),
        ];
        const markdown = serializeBlocksToMarkdown(blocks);
        expect(markdown).toBe("## Overview\n\nTeam-facing scope\n\n## Requirements\n\n- Add MFA\n- Add RBAC\n");
    });
    it("keeps preformatted heading titles and handles empty titles/body", () => {
        const blocks = [
            createBlock({ id: "block_1", order: 0, title: "### Existing heading", markdown: "" }),
            createBlock({ id: "block_2", order: 1, title: "   ", markdown: "   " }),
        ];
        const markdown = serializeBlocksToMarkdown(blocks);
        expect(markdown).toBe("### Existing heading\n\n## Untitled Block\n");
    });
    it("ignores suggestions and metadata in document export", () => {
        const sourceBlock = createBlock({ id: "intro", order: 0, title: "Intro", markdown: "Clean content only." });
        const suggestion = createSuggestion({
            id: "suggestion_1",
            sourceBlock,
            actionId: "gap-hunter",
            scope: "document",
        });
        const readySuggestion = { ...suggestion, status: "ready", outputMarkdown: "AI-only panel content" };
        const document = createDocument({
            title: "Spec with AI data",
            blocks: [sourceBlock],
            suggestions: [readySuggestion],
        });
        const markdown = serializeDocumentToMarkdown(document);
        expect(markdown).toContain("## Intro");
        expect(markdown).toContain("Clean content only.");
        expect(markdown).not.toContain("AI-only panel content");
        expect(markdown).not.toContain("gap-hunter");
    });
    it("builds portable markdown file names", () => {
        expect(buildMarkdownExportFileName("  Alpha / Spec v1  ")).toBe("alpha-spec-v1.md");
        expect(buildMarkdownExportFileName("   ")).toBe("speccomposer-export.md");
    });
});
