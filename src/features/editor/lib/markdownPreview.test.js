import { describe, expect, it } from "vitest";
import { renderMarkdownToHtml } from "./markdownPreview";
describe("renderMarkdownToHtml", () => {
    it("renders unordered lists and ordered lists", () => {
        const html = renderMarkdownToHtml(["- one", "- two", "", "1. first", "2. second"].join("\n"));
        expect(html).toContain("<ul>");
        expect(html).toContain("<li>one</li>");
        expect(html).toContain("<ol>");
        expect(html).toContain("<li>first</li>");
    });
    it("renders markdown tables", () => {
        const html = renderMarkdownToHtml(["| Name | Priority |", "| --- | --- |", "| Auth | High |", "| Export | Medium |"].join("\n"));
        expect(html).toContain("<table>");
        expect(html).toContain("<th>Name</th>");
        expect(html).toContain("<td>Auth</td>");
        expect(html).toContain("<td>Medium</td>");
    });
    it("escapes raw html", () => {
        const html = renderMarkdownToHtml("<script>alert('xss')</script>");
        expect(html).not.toContain("<script>");
        expect(html).toContain("&lt;script&gt;");
    });
});
