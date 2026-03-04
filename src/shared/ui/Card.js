import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "../lib/cn";
export function Card({ children, title, description, className }) {
    return (_jsxs("section", { className: cn("rounded-xl border border-zinc-200 bg-zinc-50/60 p-4", className), children: [_jsxs("header", { className: "mb-4", children: [_jsx("h3", { className: "text-base font-semibold text-ink", children: title }), description ? _jsx("p", { className: "mt-1 text-sm text-zinc-600", children: description }) : null] }), children] }));
}
