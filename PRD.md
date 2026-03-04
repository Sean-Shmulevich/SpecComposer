# SpecComposer — Product Requirements Document

**Version:** 0.1 (Draft)
**Status:** In Progress
**Last Updated:** 2026-02-27

---

## 1. Overview

### 1.1 Problem Statement

Writing business specifications and functional requirements is hard. The process is non-linear, inconsistent, and prone to gaps. Existing tools either treat the document as one flat blob of text (Google Docs, Notion) or require heavy tooling overhead (Jira, Confluence). There is no tool that treats a spec document as a set of **discrete, refineable units** that an AI can act on intelligently.

### 1.2 Vision

SpecComposer is an AI-assisted Markdown editor modeled after Jupyter Notebooks — but for structured prose. Each "block" is a self-contained section of a requirements document. Between blocks, users can invoke AI actions to expand, critique, clean up, or validate the content above. The AI is a collaborator, not an autocomplete.

### 1.3 Target Audience

- Software product managers writing functional/non-functional requirements
- Technical leads translating business needs into structured specs
- Founders and small teams drafting MVPs without a formal PM structure
- Technical writers maintaining living specification documents

---

## 2. Core Concepts

### 2.1 The Block

A **Block** is the fundamental unit of SpecComposer. It maps roughly to a section of a Markdown document — a heading followed by its associated content (paragraphs, bullet lists, numbered lists, etc.).

**Key properties:**
- Has a **title** (typically a Markdown `##` or `###` heading)
- Contains **freeform Markdown** content: prose, bullet lists, numbered lists, tables
- Is **independently addressable** by AI actions
- Has no schema — content type is inferred by the AI at action time
- Is **portable**: blocks can be pasted in from external Markdown or started fresh

**What a block is NOT:**
- A code cell (no execution)
- A database row (no enforced schema)
- A form (no fixed fields)

### 2.2 The AI Action

An **AI Action** is an operation the user invokes between or on a block. Actions produce output that appears **below the block** as a suggestion panel. The user reviews the output and manually merges what they want into the block.

**Action scope:**
- **Block-scoped:** AI only sees the content of the target block
- **Document-scoped:** AI sees all blocks in the current file as context

**Action output behavior:**
- Output appears in a collapsible suggestion panel beneath the block
- Output is **never auto-applied** — user must explicitly copy/merge content into the block
- Output panel can be dismissed without affecting the block
- Multiple action outputs can coexist below a block simultaneously

### 2.3 The Document

A SpecComposer document is a sequence of blocks. It maps 1:1 to a standard Markdown file on export.

**Export behavior:**
- All AI action outputs and suggestion panels are stripped
- Block titles and content are serialized as plain Markdown
- The output is a clean, portable `.md` file

---

## 3. Features

### 3.1 Block Editor

- Blocks are rendered in a vertical list, top to bottom
- Each block has:
  - An editable title field
  - A Markdown editor body (with live preview toggle)
  - An AI action toolbar that appears between blocks
- Blocks can be reordered via drag-and-drop
- Blocks can be added, deleted, duplicated
- Blocks can be collapsed to title-only view for document overview

### 3.2 Predefined AI Actions (V1 Set)

These are the core built-in actions. All are available in block scope by default; document scope is an explicit opt-in toggle per action.

#### `Gap Hunter`
- **What it does:** Identifies missing edge cases, unstated assumptions, and uncovered scenarios in a block
- **Best for:** Functional requirement lists
- **Example output:** "This block defines the happy path for user login but does not address: rate limiting, account lockout, SSO/OAuth flows, or session expiry behavior."
- **Scope:** Block (with optional Document toggle to cross-reference other blocks)

#### `Ambiguity Destroyer`
- **What it does:** Finds vague or unmeasurable language and suggests concrete, specific alternatives
- **Best for:** Non-functional requirements ("the system should be fast")
- **Example output:** "'Fast' is undefined. Consider: p95 API response time < 200ms, page LCP < 2.5s (Core Web Vitals), or support 5,000 concurrent users at peak load."
- **Scope:** Block

#### `Consistency Check`
- **What it does:** Reviews the current block for internal contradictions or conflicting statements
- **Best for:** Any requirements block after a round of editing
- **Example output:** "Requirement 3 states the system must support offline mode. Requirement 7 states all data must sync in real-time. These conflict — clarify when real-time sync is required vs. when offline is acceptable."
- **Scope:** Block or Document

#### `Scenario Expander`
- **What it does:** Takes a list of features or requirements and generates corresponding user stories or Gherkin-style acceptance criteria
- **Best for:** Feature blocks that need test coverage framing
- **Example output:** Given/When/Then scenarios for each listed requirement
- **Scope:** Block

#### `Stakeholder Review`
- **What it does:** Critiques the document from a specified stakeholder perspective
- **Personas available:** Developer, Product Manager, Security Engineer, UX Designer, Legal/Compliance
- **Best for:** Document-level sanity check before sharing externally
- **Example output:** "From a Security Engineer's perspective: there is no mention of authentication token expiry, data encryption at rest, or GDPR compliance requirements."
- **Scope:** Document only

#### `Spell & Style Correction`
- **What it does:** Grammar, spelling, and professional tone cleanup. No structural changes.
- **Scope:** Block

### 3.3 User-Defined Actions

Users can define custom AI actions stored at the application level (global) or per-document (local, saved in document frontmatter).

**Each custom action defines:**
- A **name** (displayed in the action menu)
- A **prompt template** (supports `{{block_content}}` and `{{document_content}}` variables)
- A **scope** (block or document)
- An optional **description**

**Example custom action:**
```
Name: "Check Against Stripe API Constraints"
Prompt: "Review the following requirements block and identify any constraints or limitations imposed by the Stripe API that might affect implementation:\n\n{{block_content}}"
Scope: Block
```

### 3.4 Document Management

- Documents are stored as `.md` files locally (browser LocalStorage for V1, file system for V2)
- Document list/sidebar for navigating multiple specs
- Autosave on every edit
- Export to clean Markdown (all AI metadata stripped)
- Import from existing Markdown (splits on heading levels into blocks)

---

## 4. UX & Interaction Design

### 4.1 Core Interaction Loop

```
1. User creates a block (or pastes in existing Markdown)
2. User writes/edits content in block editor
3. User clicks AI action button between blocks
4. AI action runs, suggestion panel appears below block
5. User reads output, manually copies/rewrites block content
6. User dismisses suggestion panel
7. Repeat
```

### 4.2 Action Trigger UX

- A subtle `+ AI` button appears between blocks on hover
- Clicking it opens a dropdown with all available actions
- Document-scoped actions are visually distinguished (e.g., a globe icon)
- Running an action shows a loading state in the suggestion panel
- Completed output is collapsible/expandable

### 4.3 Suggestion Panel

- Appears inline below the source block
- Styled differently from block content (distinct background/border)
- Has a copy-all button and a dismiss button
- Does NOT modify the block automatically

---

## 5. Technical Architecture (High-Level)

### 5.1 Frontend

- **Framework:** React (with TypeScript) — chosen for ecosystem maturity and component model
- **Editor:** ProseMirror or CodeMirror 6 for the Markdown editor (both support custom block structures)
- **Styling:** Tailwind CSS
- **State management:** Zustand or Jotai (lightweight, no Redux overhead for V1)

### 5.2 AI Integration

- **V1:** BYO API key (OpenAI GPT-4o or Anthropic Claude) — no hosted backend required
- API key stored in browser LocalStorage (user-managed)
- All LLM calls made client-side to provider API directly
- Prompt templates are built and dispatched in the frontend

### 5.3 Data Storage

- **V1:** LocalStorage / IndexedDB for document persistence (local-first, no login required)
- **V2:** Optional backend (Node.js + SQLite or Supabase) for sync and collaboration

### 5.4 Export

- Markdown serialization strips all non-content metadata from blocks
- Output is a valid, clean `.md` file compatible with any Markdown renderer

---

## 6. Out of Scope (V1)

- Real-time collaboration / multiplayer
- Code cell execution
- Version history / git integration (planned for V2)
- Mobile support
- Native desktop app (Electron/Tauri)
- Built-in AI model (no hosted inference in V1)

---

## 7. Success Metrics

- User can create a multi-block spec document and export clean Markdown in < 5 minutes
- AI actions return contextually relevant output for requirements blocks > 80% of user satisfaction rating
- Custom actions are used by > 30% of active users (indicating the preset actions leave gaps)
- Document import from existing Markdown works without data loss

---

## 8. Open Questions

1. **Block isolation vs. document awareness:** Should "Gap Hunter" automatically cross-reference other blocks, or is that a separate explicit action? (Recommendation: explicit for V1 — keep UX simple.)
2. **Output merge UX:** Is copy-paste sufficient, or do we need click-to-insert buttons per suggestion item?
3. **Custom prompt storage:** Per-document frontmatter vs. global app settings?
4. **Stack answered:** React + BYO key + LocalStorage for V1.

---

## 9. Milestones

| Phase | Scope | Target |
|---|---|---|
| V0 | Block editor with Markdown, no AI | MVP shell |
| V1 | Predefined AI actions, BYO key, export | Public open source release |
| V2 | Custom actions, document import, file system storage | Feature complete |
| V3 | Collaboration, version history | Growth phase |
