import { jsx as _jsx } from "react/jsx-runtime";
import { cn } from "../lib/cn";
export function Input({ className, ...props }) {
    return (_jsx("input", { className: cn("w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 shadow-sm outline-none placeholder:text-zinc-400 focus:border-accent focus:ring-2 focus:ring-accent/20", className), ...props }));
}
