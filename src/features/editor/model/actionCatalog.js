import { createAction } from "./documentModels";
export const PREDEFINED_AI_ACTIONS = [
    createAction({
        id: "gap-hunter",
        name: "Gap Hunter",
        description: "Find missing edge cases and unstated assumptions.",
        type: "predefined",
        scope: "block",
    }),
    createAction({
        id: "ambiguity-destroyer",
        name: "Ambiguity Destroyer",
        description: "Replace vague language with measurable criteria.",
        type: "predefined",
        scope: "block",
    }),
    createAction({
        id: "consistency-check",
        name: "Consistency Check",
        description: "Detect contradictions in this block or across the document.",
        type: "predefined",
        scope: "document",
    }),
    createAction({
        id: "scenario-expander",
        name: "Scenario Expander",
        description: "Generate user stories and acceptance scenarios.",
        type: "predefined",
        scope: "block",
    }),
    createAction({
        id: "stakeholder-review",
        name: "Stakeholder Review",
        description: "Review from a stakeholder persona perspective.",
        type: "predefined",
        scope: "document",
    }),
    createAction({
        id: "spell-style-correction",
        name: "Spell & Style Correction",
        description: "Correct grammar, spelling, and tone without structural rewrites.",
        type: "predefined",
        scope: "block",
    }),
];
