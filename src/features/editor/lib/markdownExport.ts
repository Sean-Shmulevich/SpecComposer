import type { BlockModel, DocumentModel } from "../model/documentModels";

const DEFAULT_EXPORT_HEADING_LEVEL = 2;
const DEFAULT_EXPORT_FILENAME = "speccomposer-export.md";

export function serializeBlocksToMarkdown(blocks: BlockModel[]): string {
  if (blocks.length === 0) {
    return "";
  }

  const sections = [...blocks]
    .sort((left, right) => left.order - right.order)
    .map((block) => serializeBlockSection(block));

  return `${sections.join("\n\n")}\n`;
}

export function serializeDocumentToMarkdown(document: Pick<DocumentModel, "blocks">): string {
  return serializeBlocksToMarkdown(document.blocks);
}

export function buildMarkdownExportFileName(documentTitle: string): string {
  const normalizedTitle = documentTitle
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!normalizedTitle) {
    return DEFAULT_EXPORT_FILENAME;
  }

  return `${normalizedTitle}.md`;
}

export function downloadMarkdownExport(documentTitle: string, markdown: string): void {
  if (typeof document === "undefined" || typeof window === "undefined") {
    throw new Error("Markdown export is only available in a browser environment.");
  }

  const fileName = buildMarkdownExportFileName(documentTitle);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const downloadUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = downloadUrl;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(downloadUrl);
}

function serializeBlockSection(block: BlockModel): string {
  const heading = toMarkdownHeading(block.title);
  const body = normalizeMarkdownBody(block.markdown);

  if (!body) {
    return heading;
  }

  return `${heading}\n\n${body}`;
}

function toMarkdownHeading(title: string): string {
  const normalizedTitle = title
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trim())
    .join(" ")
    .trim();

  if (!normalizedTitle) {
    return `${"#".repeat(DEFAULT_EXPORT_HEADING_LEVEL)} Untitled Block`;
  }

  if (/^#{1,6}\s+/.test(normalizedTitle)) {
    return normalizedTitle;
  }

  return `${"#".repeat(DEFAULT_EXPORT_HEADING_LEVEL)} ${normalizedTitle}`;
}

function normalizeMarkdownBody(markdown: string): string {
  return markdown.replace(/\r\n/g, "\n").trimEnd();
}
