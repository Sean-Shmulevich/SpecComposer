import { Card } from "../../../shared/ui/Card";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import { TextArea } from "../../../shared/ui/TextArea";

export function EditorHomePage(): JSX.Element {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-ink">Document Workspace</h2>
        <p className="mt-2 text-sm text-zinc-600">
          Foundation shell for block-based editing and AI actions. Next tasks will wire real block models and
          behaviors.
        </p>
      </div>

      <Card title="Starter Block Primitive" description="Shared components for upcoming editor workflows.">
        <div className="space-y-3">
          <Input aria-label="Block title" placeholder="Block title (e.g. Functional Requirements)" />
          <TextArea aria-label="Block content" rows={6} placeholder="Write block markdown here..." />
          <div className="flex justify-end gap-2">
            <Button variant="secondary">Preview</Button>
            <Button>Add Block</Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
