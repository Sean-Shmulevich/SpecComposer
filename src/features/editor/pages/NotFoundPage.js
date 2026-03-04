import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Link } from "react-router-dom";
import { Button } from "../../../shared/ui/Button";
export function NotFoundPage() {
    return (_jsxs("div", { className: "flex min-h-52 flex-col items-center justify-center gap-4 text-center", children: [_jsx("p", { className: "text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500", children: "404" }), _jsx("h2", { className: "text-2xl font-semibold text-ink", children: "Route not found" }), _jsx(Link, { to: "/", children: _jsx(Button, { children: "Back to workspace" }) })] }));
}
