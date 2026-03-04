import type { ActionModel, BlockModel, SuggestionOutputModel } from "../../editor/model";
import { assertActionScopeAllowed, isStakeholderReviewAction } from "../../editor/model";

export type BuildActionPromptInput = {
  action: ActionModel;
  suggestion: SuggestionOutputModel;
  blocks: BlockModel[];
};

export type BuiltActionPrompt = {
  systemPrompt: string;
  userPrompt: string;
};

export function buildActionPrompt(input: BuildActionPromptInput): BuiltActionPrompt {
  assertActionScopeAllowed(input.action, input.suggestion.scope);
  if (isStakeholderReviewAction(input.action) && !input.suggestion.stakeholderPersona) {
    throw new Error("Stakeholder Review requires selecting a persona.");
  }

  const sourceTitle = input.suggestion.sourceBlockSnapshot.title || `Block ${input.suggestion.sourceBlockSnapshot.order + 1}`;
  const sourceContent = input.suggestion.sourceBlockSnapshot.markdown.trim() || "(no block content)";
  const documentContent = formatDocumentContext(input.blocks);
  const description = input.action.description?.trim() || "Review and improve this requirements content.";

  const userPrompt =
    input.action.type === "custom" && input.action.promptTemplate
      ? buildCustomPrompt(input.action, sourceTitle, sourceContent, documentContent, input.suggestion.scope)
      : buildPredefinedPrompt(input.action, sourceTitle, sourceContent, documentContent, description, input.suggestion);

  return {
    systemPrompt: "You are an expert product requirements editor. Provide practical, specific markdown suggestions.",
    userPrompt,
  };
}

function buildCustomPrompt(
  action: ActionModel,
  sourceTitle: string,
  sourceContent: string,
  documentContent: string,
  scope: SuggestionOutputModel["scope"],
): string {
  const template = action.promptTemplate?.trim() || "{{block_content}}";
  const templateContext = {
    block_content: sourceContent,
    document_content: scope === "document" ? documentContent : "(document context unavailable in block scope)",
  };

  const renderedPrompt = renderPromptTemplate(template, templateContext);

  return [
    `Action: ${action.name}`,
    `Scope: ${scope}`,
    `Source block title: ${sourceTitle}`,
    "",
    renderedPrompt,
    "",
    "Return concise markdown suggestions only. Do not include XML, JSON, or code fences unless required by the content.",
  ].join("\n");
}

function buildPredefinedPrompt(
  action: ActionModel,
  sourceTitle: string,
  sourceContent: string,
  documentContent: string,
  description: string,
  suggestion: SuggestionOutputModel,
): string {
  const { scope } = suggestion;
  const stakeholderPersonaLine =
    isStakeholderReviewAction(action) && suggestion.stakeholderPersona
      ? [`Stakeholder persona: ${suggestion.stakeholderPersona}`, "Critique the requirements from this persona's perspective."]
      : [];

  if (scope === "document") {
    return [
      `Action: ${action.name}`,
      `Action guidance: ${description}`,
      "Scope: document",
      ...stakeholderPersonaLine,
      "",
      `Source block title: ${sourceTitle}`,
      "Source block markdown:",
      sourceContent,
      "",
      "Document blocks:",
      documentContent,
      "",
      "Use document context for cross-block references and conflict detection.",
      "Return concise markdown suggestions only. Do not include XML, JSON, or code fences unless required by the content.",
    ].join("\n");
  }

  return [
    `Action: ${action.name}`,
    `Action guidance: ${description}`,
    "Scope: block",
    ...stakeholderPersonaLine,
    "",
    `Source block title: ${sourceTitle}`,
    "Source block markdown:",
    sourceContent,
    "",
    "Use only the source block. Do not assume document context.",
    "Return concise markdown suggestions only. Do not include XML, JSON, or code fences unless required by the content.",
  ].join("\n");
}

function renderPromptTemplate(template: string, context: Record<string, string>): string {
  return template.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (match, key) => {
    const normalizedKey = String(key).toLowerCase();
    return context[normalizedKey] ?? match;
  });
}

function formatDocumentContext(blocks: BlockModel[]): string {
  if (blocks.length === 0) {
    return "(document has no blocks)";
  }

  return blocks
    .map((block, index) => {
      const blockTitle = block.title.trim() || `Block ${index + 1}`;
      const blockMarkdown = block.markdown.trim() || "(empty)";
      return [`## ${index + 1}. ${blockTitle}`, blockMarkdown].join("\n");
    })
    .join("\n\n");
}
