import { jsx as _jsx } from "react/jsx-runtime";
export function MarkdownPreview({ markdown }) {
    if (!markdown.trim()) {
        return _jsx("p", { className: "text-sm italic text-zinc-500", children: "Nothing to preview yet." });
    }
    return _jsx("div", { className: "markdown-preview", dangerouslySetInnerHTML: { __html: renderMarkdownToHtml(markdown) } });
}
export function renderMarkdownToHtml(markdown) {
    const lines = markdown.replace(/\r\n/g, "\n").split("\n");
    const blocks = [];
    const paragraphLines = [];
    let openListType = null;
    let inCodeFence = false;
    let codeFenceLanguage = "";
    let codeFenceLines = [];
    const flushParagraph = () => {
        if (paragraphLines.length === 0) {
            return;
        }
        const content = paragraphLines.map((line) => renderInlineMarkdown(line.trim())).join(" ");
        blocks.push(`<p>${content}</p>`);
        paragraphLines.length = 0;
    };
    const closeList = () => {
        if (!openListType) {
            return;
        }
        blocks.push(`</${openListType}>`);
        openListType = null;
    };
    const closeCodeFence = () => {
        const languageClass = codeFenceLanguage ? ` class="language-${escapeHtml(codeFenceLanguage)}"` : "";
        blocks.push(`<pre><code${languageClass}>${escapeHtml(codeFenceLines.join("\n"))}</code></pre>`);
        inCodeFence = false;
        codeFenceLanguage = "";
        codeFenceLines = [];
    };
    for (let index = 0; index < lines.length; index += 1) {
        const line = lines[index] ?? "";
        if (inCodeFence) {
            if (/^\s*```/.test(line)) {
                closeCodeFence();
            }
            else {
                codeFenceLines.push(line);
            }
            continue;
        }
        const fenceMatch = line.match(/^\s*```([\w-]+)?\s*$/);
        if (fenceMatch) {
            flushParagraph();
            closeList();
            inCodeFence = true;
            codeFenceLanguage = fenceMatch[1] ?? "";
            continue;
        }
        if (!line.trim()) {
            flushParagraph();
            closeList();
            continue;
        }
        const headingMatch = line.match(/^\s{0,3}(#{1,6})\s+(.*)$/);
        if (headingMatch) {
            flushParagraph();
            closeList();
            const headingLevel = headingMatch[1].length;
            const headingContent = renderInlineMarkdown(headingMatch[2]);
            blocks.push(`<h${headingLevel}>${headingContent}</h${headingLevel}>`);
            continue;
        }
        const maybeHeaderRow = parseTableRow(line);
        const nextLine = lines[index + 1] ?? "";
        if (maybeHeaderRow && isTableDivider(nextLine)) {
            flushParagraph();
            closeList();
            const tableRows = [];
            index += 1;
            for (let rowIndex = index + 1; rowIndex < lines.length; rowIndex += 1) {
                const row = parseTableRow(lines[rowIndex] ?? "");
                if (!row) {
                    break;
                }
                tableRows.push(`<tr>${row.map((cell) => `<td>${renderInlineMarkdown(cell)}</td>`).join("")}</tr>`);
                index = rowIndex;
            }
            const headerHtml = maybeHeaderRow.map((cell) => `<th>${renderInlineMarkdown(cell)}</th>`).join("");
            const bodyHtml = tableRows.length > 0 ? `<tbody>${tableRows.join("")}</tbody>` : "";
            blocks.push(`<table><thead><tr>${headerHtml}</tr></thead>${bodyHtml}</table>`);
            continue;
        }
        const unorderedMatch = line.match(/^\s*[-*+]\s+(.+)$/);
        const orderedMatch = line.match(/^\s*\d+\.\s+(.+)$/);
        const listType = unorderedMatch ? "ul" : orderedMatch ? "ol" : null;
        if (listType) {
            flushParagraph();
            if (openListType !== listType) {
                closeList();
                openListType = listType;
                blocks.push(`<${listType}>`);
            }
            const listText = unorderedMatch?.[1] ?? orderedMatch?.[1] ?? "";
            blocks.push(`<li>${renderInlineMarkdown(listText)}</li>`);
            continue;
        }
        closeList();
        paragraphLines.push(line);
    }
    if (inCodeFence) {
        closeCodeFence();
    }
    flushParagraph();
    closeList();
    return blocks.join("");
}
function renderInlineMarkdown(source) {
    return (escapeHtml(source)
        .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noreferrer">$1</a>')
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/__([^_]+)__/g, "<strong>$1</strong>")
        .replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,!?]|$)/g, "$1<em>$2</em>")
        .replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?]|$)/g, "$1<em>$2</em>"));
}
function parseTableRow(line) {
    if (!line.includes("|")) {
        return null;
    }
    const rawCells = line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|");
    if (rawCells.length < 2) {
        return null;
    }
    return rawCells.map((cell) => cell.trim());
}
function isTableDivider(line) {
    const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
    if (!trimmed) {
        return false;
    }
    return trimmed
        .split("|")
        .map((cell) => cell.trim())
        .every((cell) => /^:?-{3,}:?$/.test(cell));
}
function escapeHtml(input) {
    return input
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
