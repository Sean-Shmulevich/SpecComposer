import type { PropsWithChildren } from "react";

import { cn } from "../lib/cn";

type CardProps = PropsWithChildren<{
  title: string;
  description?: string;
  className?: string;
}>;

export function Card({ children, title, description, className }: CardProps): JSX.Element {
  return (
    <section className={cn("rounded-xl border border-zinc-200 bg-zinc-50/60 p-4", className)}>
      <header className="mb-4">
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        {description ? <p className="mt-1 text-sm text-zinc-600">{description}</p> : null}
      </header>
      {children}
    </section>
  );
}
