const TABLE_SEPARATOR_PATTERN = /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/;

export function renderMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const fragments: string[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index] ?? "";
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2] ?? "";
      fragments.push(`<h${level}>${renderInlineMarkdown(content)}</h${level}>`);
      index += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      index += 1;

      while (index < lines.length && !(lines[index] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[index] ?? "");
        index += 1;
      }

      if (index < lines.length) {
        index += 1;
      }

      fragments.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    if (isTableHeaderLine(trimmed) && index + 1 < lines.length && TABLE_SEPARATOR_PATTERN.test((lines[index + 1] ?? "").trim())) {
      const headerCells = parseTableCells(trimmed);
      const bodyRows: string[][] = [];
      index += 2;

      while (index < lines.length) {
        const rowLine = (lines[index] ?? "").trim();

        if (!rowLine || !rowLine.includes("|")) {
          break;
        }

        bodyRows.push(parseTableCells(rowLine));
        index += 1;
      }

      const headerHtml = headerCells.map((cell) => `<th>${renderInlineMarkdown(cell)}</th>`).join("");
      const bodyHtml = bodyRows
        .map((row) => `<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join("")}</tr>`)
        .join("");

      fragments.push(`<table><thead><tr>${headerHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`);
      continue;
    }

    if (isUnorderedListLine(trimmed)) {
      const items: string[] = [];

      while (index < lines.length && isUnorderedListLine((lines[index] ?? "").trim())) {
        const rawItem = (lines[index] ?? "").trim().replace(/^[-*+]\s+/, "");
        items.push(`<li>${renderInlineMarkdown(rawItem)}</li>`);
        index += 1;
      }

      fragments.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (isOrderedListLine(trimmed)) {
      const items: string[] = [];

      while (index < lines.length && isOrderedListLine((lines[index] ?? "").trim())) {
        const rawItem = (lines[index] ?? "").trim().replace(/^\d+\.\s+/, "");
        items.push(`<li>${renderInlineMarkdown(rawItem)}</li>`);
        index += 1;
      }

      fragments.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    const paragraphLines: string[] = [trimmed];
    index += 1;

    while (index < lines.length) {
      const nextTrimmed = (lines[index] ?? "").trim();
      if (!nextTrimmed || startsBlock(nextTrimmed, lines[index + 1])) {
        break;
      }

      paragraphLines.push(nextTrimmed);
      index += 1;
    }

    fragments.push(`<p>${renderInlineMarkdown(paragraphLines.join(" "))}</p>`);
  }

  return fragments.join("\n");
}

function renderInlineMarkdown(content: string): string {
  const inlineCodeTokens: string[] = [];
  const tokenized = content.replace(/`([^`]+)`/g, (_match, code: string) => {
    const token = `__INLINE_CODE_${inlineCodeTokens.length}__`;
    inlineCodeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return token;
  });

  let rendered = escapeHtml(tokenized);

  rendered = rendered.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>');
  rendered = rendered.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  rendered = rendered.replace(/__([^_]+)__/g, "<strong>$1</strong>");
  rendered = rendered.replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
  rendered = rendered.replace(/(^|[^_])_([^_]+)_/g, "$1<em>$2</em>");
  rendered = rendered.replace(/~~([^~]+)~~/g, "<del>$1</del>");

  return rendered.replace(/__INLINE_CODE_(\d+)__/g, (_match, idx: string) => inlineCodeTokens[Number.parseInt(idx, 10)] ?? "");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function isTableHeaderLine(line: string): boolean {
  return line.includes("|") && parseTableCells(line).length >= 2;
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isUnorderedListLine(line: string): boolean {
  return /^[-*+]\s+/.test(line);
}

function isOrderedListLine(line: string): boolean {
  return /^\d+\.\s+/.test(line);
}

function startsBlock(line: string, nextLine?: string): boolean {
  return (
    /^(#{1,6})\s+/.test(line) ||
    line.startsWith("```") ||
    isUnorderedListLine(line) ||
    isOrderedListLine(line) ||
    (isTableHeaderLine(line) && !!nextLine && TABLE_SEPARATOR_PATTERN.test((nextLine ?? "").trim()))
  );
}
