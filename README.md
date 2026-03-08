# SpecComposer

AI-assisted specification editor where documents are built from discrete, refineable blocks — like Jupyter Notebooks, but for structured prose.

## What It Does

SpecComposer treats a requirements document as a sequence of **blocks** — each one independently addressable by AI. Instead of dumping your whole spec into ChatGPT, you target specific sections with focused actions:

- **Gap Hunter** — scans a block for missing requirements, edge cases, and unstated assumptions
- **Ambiguity Destroyer** — flags vague language and suggests precise alternatives
- **Expand** — takes a bullet point and turns it into a full section
- **Critique** — provides structured feedback on completeness and clarity

AI suggestions appear in a panel below the block. Nothing is auto-applied — you review and merge what makes sense.

## Key Features

- **Block-based editing** — each section is a self-contained unit with its own title and Markdown content
- **AI actions between blocks** — invoke AI on individual blocks or the full document
- **BYO API key** — bring your own OpenAI or Anthropic key (stored in-browser only)
- **LocalStorage persistence** — your documents stay in the browser, no backend required
- **Markdown export** — export a clean `.md` file with all AI panels stripped
- **Drag-and-drop reorder** — rearrange sections freely
- **Live Markdown preview** — toggle between edit and preview modes

## Stack

- React 18 + TypeScript
- Vite
- Zustand (state management)
- Tailwind CSS
- No backend — runs entirely in the browser

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173` and start writing.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start local dev server |
| `npm run build` | Typecheck + production build |
| `npm run preview` | Preview production build |
| `npm run typecheck` | TypeScript check only |
| `npm run test` | Run unit tests (Vitest) |

## Why?

Existing tools treat specs as flat text (Google Docs) or require heavy tooling (Jira/Confluence). SpecComposer sits in between — lightweight enough to just open and start writing, structured enough that AI can actually help you think through requirements instead of just autocompleting them.

## License

MIT
