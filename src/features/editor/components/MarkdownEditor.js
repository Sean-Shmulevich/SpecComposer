import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Button } from "../../../shared/ui";
import { TextArea } from "../../../shared/ui/TextArea";
import { MarkdownPreview } from "../ui/MarkdownPreview";
export function MarkdownEditor({ blockLabel, markdown, onChange }) {
    const [mode, setMode] = useState("edit");
    const isPreview = mode === "preview";
    return (_jsxs("div", { className: "rounded-lg border border-zinc-200 bg-zinc-50/50 p-2", children: [_jsxs("div", { className: "mb-2 flex items-center justify-end gap-2", children: [_jsx(Button, { variant: isPreview ? "ghost" : "secondary", "aria-pressed": !isPreview, "aria-label": `${blockLabel} edit mode`, onClick: () => setMode("edit"), children: "Edit" }), _jsx(Button, { variant: isPreview ? "secondary" : "ghost", "aria-pressed": isPreview, "aria-label": `${blockLabel} preview mode`, onClick: () => setMode("preview"), children: "Preview" })] }), isPreview ? (_jsx("div", { "aria-label": `${blockLabel} markdown preview`, className: "min-h-40 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900", children: _jsx(MarkdownPreview, { markdown: markdown }) })) : (_jsx(TextArea, { "aria-label": `${blockLabel} markdown`, rows: 8, placeholder: "Write block markdown here...", value: markdown, onChange: (event) => onChange(event.target.value) }))] }));
}
