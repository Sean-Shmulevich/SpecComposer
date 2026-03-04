import type { ActionModel, BlockModel, SuggestionOutputModel } from "../../editor/model";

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
  const sourceTitle = input.suggestion.sourceBlockSnapshot.title || `Block ${input.suggestion.sourceBlockSnapshot.order + 1}`;
  const sourceContent = input.suggestion.sourceBlockSnapshot.markdown.trim() || "(no block content)";
  const description = input.action.description?.trim() || "Review and improve this requirements content.";

  const documentContext =
    input.suggestion.scope === "document"
      ? formatDocumentContext(input.blocks)
      : "Document context is disabled for this run. Use only the source block.";

  const userPrompt = [
    `Action: ${input.action.name}`,
    `Action guidance: ${description}`,
    `Scope: ${input.suggestion.scope === "document" ? "document" : "block"}`,
    "",
    `Source block title: ${sourceTitle}`,
    "Source block markdown:",
    sourceContent,
    "",
    "Document blocks:",
    documentContext,
    "",
    "Return concise markdown suggestions only. Do not include XML, JSON, or code fences unless required by the content.",
  ].join("\n");

  return {
    systemPrompt: "You are an expert product requirements editor. Provide practical, specific markdown suggestions.",
    userPrompt,
  };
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
