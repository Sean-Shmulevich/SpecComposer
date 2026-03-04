import { createAction } from "./documentModels";
export const PREDEFINED_AI_ACTIONS = [
    createAction({
        id: "gap-hunter",
        name: "Gap Hunter",
        description: "Find missing edge cases and unstated assumptions.",
        type: "predefined",
        scope: "block",
        allowedScopes: ["block", "document"],
    }),
    createAction({
        id: "ambiguity-destroyer",
        name: "Ambiguity Destroyer",
        description: "Replace vague language with measurable criteria.",
        type: "predefined",
        scope: "block",
        allowedScopes: ["block"],
    }),
    createAction({
        id: "consistency-check",
        name: "Consistency Check",
        description: "Detect contradictions in this block or across the document.",
        type: "predefined",
        scope: "block",
        allowedScopes: ["block", "document"],
    }),
    createAction({
        id: "scenario-expander",
        name: "Scenario Expander",
        description: "Generate user stories and acceptance scenarios.",
        type: "predefined",
        scope: "block",
        allowedScopes: ["block"],
    }),
    createAction({
        id: "stakeholder-review",
        name: "Stakeholder Review",
        description: "Review from a stakeholder persona perspective.",
        type: "predefined",
        scope: "document",
        allowedScopes: ["document"],
    }),
    createAction({
        id: "spell-style-correction",
        name: "Spell & Style Correction",
        description: "Correct grammar, spelling, and tone without structural rewrites.",
        type: "predefined",
        scope: "block",
        allowedScopes: ["block"],
    }),
];
export function getAllowedScopesForAction(action) {
    return action.allowedScopes && action.allowedScopes.length > 0 ? action.allowedScopes : [action.scope];
}
export function isScopeAllowedForAction(action, scope) {
    return getAllowedScopesForAction(action).includes(scope);
}
export function assertActionScopeAllowed(action, scope) {
    if (!isScopeAllowedForAction(action, scope)) {
        const allowedList = getAllowedScopesForAction(action).join(", ");
        throw new Error(`Action "${action.name}" does not allow "${scope}" scope. Allowed scopes: ${allowedList}.`);
    }
}
export function isStakeholderReviewAction(action) {
    return action.id === "stakeholder-review";
}
