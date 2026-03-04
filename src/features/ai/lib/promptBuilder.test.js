import { describe, expect, it } from "vitest";
import { createAction, createBlock, createSuggestion } from "../../editor/model";
import { buildActionPrompt } from "./promptBuilder";
describe("buildActionPrompt", () => {
    const sourceBlock = createBlock({
        id: "b1",
        order: 0,
        title: "Authentication",
        markdown: "Users must sign in with email and password.",
    });
    const otherBlock = createBlock({
        id: "b2",
        order: 1,
        title: "Billing",
        markdown: "Invoices are generated monthly.",
    });
    it("limits prompt context to source block for block-scoped runs", () => {
        const suggestion = createSuggestion({
            sourceBlock,
            actionId: "gap-hunter",
            scope: "block",
        });
        const action = createAction({
            id: "gap-hunter",
            name: "Gap Hunter",
            type: "predefined",
            scope: "block",
            description: "Find missing edge cases.",
        });
        const prompt = buildActionPrompt({
            action,
            suggestion,
            blocks: [sourceBlock, otherBlock],
        });
        expect(prompt.userPrompt).toContain("Scope: block");
        expect(prompt.userPrompt).toContain("Users must sign in with email and password.");
        expect(prompt.userPrompt).toContain("Use only the source block. Do not assume document context.");
        expect(prompt.userPrompt).not.toContain("Invoices are generated monthly.");
    });
    it("includes full document context for document-scoped runs", () => {
        const suggestion = createSuggestion({
            sourceBlock,
            actionId: "consistency-check",
            scope: "document",
        });
        const action = createAction({
            id: "consistency-check",
            name: "Consistency Check",
            type: "predefined",
            scope: "document",
            description: "Detect cross-block contradictions.",
        });
        const prompt = buildActionPrompt({
            action,
            suggestion,
            blocks: [sourceBlock, otherBlock],
        });
        expect(prompt.userPrompt).toContain("Scope: document");
        expect(prompt.userPrompt).toContain("## 2. Billing");
        expect(prompt.userPrompt).toContain("Invoices are generated monthly.");
    });
    it("renders custom template placeholders with scope-aware values", () => {
        const suggestion = createSuggestion({
            sourceBlock,
            actionId: "custom-check",
            scope: "block",
        });
        const action = createAction({
            id: "custom-check",
            name: "Custom Check",
            type: "custom",
            scope: "block",
            promptTemplate: "Review:\n{{block_content}}\n\nContext:\n{{document_content}}",
        });
        const prompt = buildActionPrompt({
            action,
            suggestion,
            blocks: [sourceBlock, otherBlock],
        });
        expect(prompt.userPrompt).toContain("Users must sign in with email and password.");
        expect(prompt.userPrompt).toContain("(document context unavailable in block scope)");
        expect(prompt.userPrompt).not.toContain("{{block_content}}");
        expect(prompt.userPrompt).not.toContain("{{document_content}}");
    });
    it("includes persona instructions for stakeholder review", () => {
        const suggestion = createSuggestion({
            sourceBlock,
            actionId: "stakeholder-review",
            scope: "document",
            stakeholderPersona: "Security Engineer",
        });
        const action = createAction({
            id: "stakeholder-review",
            name: "Stakeholder Review",
            type: "predefined",
            scope: "document",
            allowedScopes: ["document"],
            description: "Review from a stakeholder perspective.",
        });
        const prompt = buildActionPrompt({
            action,
            suggestion,
            blocks: [sourceBlock, otherBlock],
        });
        expect(prompt.userPrompt).toContain("Stakeholder persona: Security Engineer");
        expect(prompt.userPrompt).toContain("Critique the requirements from this persona's perspective.");
    });
    it("rejects prompts when selected scope is not allowed for the action", () => {
        const suggestion = createSuggestion({
            sourceBlock,
            actionId: "ambiguity-destroyer",
            scope: "document",
        });
        const action = createAction({
            id: "ambiguity-destroyer",
            name: "Ambiguity Destroyer",
            type: "predefined",
            scope: "block",
            allowedScopes: ["block"],
        });
        expect(() => buildActionPrompt({
            action,
            suggestion,
            blocks: [sourceBlock, otherBlock],
        })).toThrow(/does not allow "document" scope/);
    });
});
