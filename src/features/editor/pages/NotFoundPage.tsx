import { Link } from "react-router-dom";

import { Button } from "../../../shared/ui/Button";

export function NotFoundPage(): JSX.Element {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center gap-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500">404</p>
      <h2 className="text-2xl font-semibold text-ink">Route not found</h2>
      <Link to="/">
        <Button>Back to workspace</Button>
      </Link>
    </div>
  );
}
